// Run with Node 24 and Miniflare 5. The database, test credentials and records are ephemeral.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Miniflare, convertV4MiniflareOptions } = require('miniflare');
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes, randomUUID } = require('node:crypto');

const origin = 'https://test.invalid';
const secret = randomBytes(32).toString('base64');
const bindings = {
  CARE_OPEN: 'yes',
  CARE_ORIGIN: origin,
  CARE_OPERATOR: '테스트 전용',
  CARE_EMAIL: 'test@example.invalid',
  ADMIN_PASSCODE: secret,
  CARE_DATA_KEY: randomBytes(32).toString('base64'),
};
async function setup(t, open = true) {
  const src = fs.readFileSync(path.resolve(__dirname, '../server/reservations.mjs'), 'utf8');
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      compatibilityDate: '2026-08-01',
      d1Databases: ['CARE_DB'],
      bindings: open ? bindings : {},
      script: process.env.CARE_TEST_BUNDLE ? fs.readFileSync(process.env.CARE_TEST_BUNDLE,'utf8') :
        src +
        '\nexport default {fetch(request,env,ctx){ return onRequest({request,env,waitUntil:p=>ctx.waitUntil(p)}) }};',
    }),
  );
  t.after(() => mf.dispose());
  const db = await mf.getD1Database('CARE_DB');
  const sql = fs.readFileSync(path.resolve(__dirname, '../migrations/0001_reservations.sql'), 'utf8');
  await db.batch(
    sql
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => db.prepare(s)),
  );
  function client() {
    const jar = new Map();
    return async (route, data, expected = 200, method = data ? 'POST' : 'GET', override = {}) => {
      const r = await mf.dispatchFetch(origin + '/care/api/' + route, {
        method,
        headers: {
          Origin: origin,
          'Content-Type': 'application/json',
          'X-Dahome': '1',
          Cookie: [...jar.values()].join('; '),
          ...override,
        },
        body: data ? JSON.stringify(data) : undefined,
      });
      const set = r.headers.get('Set-Cookie');
      if (set) {
        assert.match(set, /HttpOnly; SameSite=Strict;.*; Secure/);
        jar.set(set.split('=')[0], set.split(';')[0]);
      }
      assert.match(r.headers.get('Cache-Control'), /no-store/);
      const json = await r.json();
      assert.equal(r.status, expected, route + ' ' + r.status + ' ' + (json.error || ''));
      return json;
    };
  }
  return { db, client, mf };
}
test('closed by default and scoped to the correct origin', async (t) => {
  const { client } = await setup(t, false);
  const c = client();
  assert.equal((await c('bootstrap')).ready, false);
  await c('applications', {}, 503);
  await c('admin/login', { password: 'test' }, 503);
  await c('bootstrap', null, 403, 'GET', { Origin: 'https://elsewhere.invalid' });
});
test('D1 guardian, admin assignment, conflicts, retries, cancellation and data minimization', async (t) => {
  const { db, client } = await setup(t);
  const a = client(),
    b = client(),
    admin = client();
  await admin('admin/queue', {}, 401);
  await admin('admin/login', { password: 'wrong' }, 401);
  await admin('admin/login', { password: secret });
  const config = await a('bootstrap');
  assert.deepEqual(config.managers, []);
  await b('bootstrap');
  const req = {
    kind: 'random',
    service: 'hospital',
    region: config.regions[0],
    day: config.dates[0],
    slot: 'am',
    phone: '01000000000',
    requestId: randomUUID(),
    quote: 45900,
    consent: config.consent,
  };
  await a('applications', req, 409);
  const m = { region: '천안시 전체', services: ['hospital', 'meal', 'care30'], hourly: 18000 };
  const m1 = (await admin('admin/managers', { ...m, name: '검증하나' }, 201)).id;
  await a('admin/queue', {}, 401);
  await a('applications', { ...req, consent: false }, 400);
  await a('applications', { ...req, day: '2020-02-31' }, 400);
  await a('applications', { ...req, quote: 1 }, 409);
  await a('applications', { ...req, phone: 'bad' }, 400);
  const { item } = await a('applications', req, 201);
  assert.equal(item.manager, m1);
  assert.equal(item.state, 'pending');
  assert.equal(item.price, 45900);
  assert.equal((await a('applications', req)).item.id, item.id);
  assert.equal((await b('applications')).items.length, 0);
  await b('applications', { ...req, requestId: randomUUID() }, 409);
  const route = 'admin/applications/' + item.id;
  await b(route + '/contact', {}, 401);
  await b('applications/' + item.id + '/cancel', {}, 409);
  const queued = await admin('admin/queue', {});
  assert.equal(queued.items.length, 1);
  assert.ok(!JSON.stringify(queued).includes(req.phone));
  const row = await db.prepare('SELECT * FROM reservations').first();
  assert.ok(!JSON.stringify(row).includes(req.phone));
  assert.equal((await admin(route + '/contact', {})).phone, req.phone);
  const m2 = (await admin('admin/managers', { ...m, name: '검증둘' }, 201)).id;
  await admin(route, { state: 'completed', version: 1 }, 409, 'PATCH');
  await admin(route, { state: 'confirmed', manager: m2, version: 1 }, 200, 'PATCH');
  await admin(route, { state: 'cancelled', version: 1 }, 409, 'PATCH');
  const [changed] = (await a('applications')).items;
  assert.equal(changed.manager, m2);
  assert.equal(changed.state, 'confirmed');
  await admin(route, { state: 'completed', version: 2 }, 409, 'PATCH');
  await a('applications/' + item.id + '/cancel', {});
  assert.equal((await db.prepare('SELECT contact FROM reservations').first()).contact, null);
  await admin(route + '/contact', {}, 404);
  await admin('admin/managers/' + m1, { active: false }, 200, 'PATCH');
  const direct = { ...req, kind: 'direct', quote: 54000, manager: m2, requestId: randomUUID() };
  const next = (await b('applications', direct, 201)).item;
  await db.prepare("UPDATE reservations SET day='2020-01-01' WHERE id=?").bind(next.id).run();
  await admin('admin/applications/' + next.id, { state: 'confirmed', version: 1 }, 200, 'PATCH');
  await admin('admin/applications/' + next.id, { state: 'completed', version: 2 }, 200, 'PATCH');
  assert.equal((await b('applications')).items[0].state, 'completed');
  await admin('admin/logout', {});
  await admin('admin/queue', {}, 401);
});
test('only one active booking wins the same slot and login is rate limited', async (t) => {
  const { db, client } = await setup(t);
  const a = client(),
    b = client();
  const cfg = await a('bootstrap');
  await b('bootstrap');
  const id = randomUUID();
  await db
    .prepare('INSERT INTO managers VALUES(?,?,?,?,?,1)')
    .bind(id, '테스트', '["meal"]', cfg.regions[0], 18000)
    .run();
  const data = {
    kind: 'direct',
    service: 'meal',
    region: cfg.regions[0],
    day: cfg.dates[3],
    slot: 'pm',
    manager: id,
    phone: '01000000000',
    quote: 36000,
    consent: cfg.consent,
  };
  const results = await Promise.allSettled(
    [a, b].map((c) => c('applications', { ...data, requestId: randomUUID() }, 201)),
  );
  assert.equal(results.filter((v) => v.status === 'fulfilled').length, 1);
  assert.match(results.find((v) => v.status === 'rejected').reason.message, /applications 409/);
  assert.equal((await db.prepare('SELECT COUNT(*) AS count FROM reservations').first()).count, 1);
  for (let i = 0; i < 6; i++) await a('admin/login', { password: 'wrong' }, 401);
  await a('admin/login', { password: secret }, 429);
});

test('built guardian and admin screens use separate sessions and sync through D1', async (t) => {
  const { JSDOM } = require('jsdom');
  const { buildSync } = require('esbuild');
  const { mf, db } = await setup(t);
  async function screen(page, js) {
    const dir = path.resolve(__dirname, '../out/care');
    const html = fs.readFileSync(path.join(dir, page), 'utf8');
    assert.doesNotMatch(html, /토스페이|현장결제|카카오톡|신용\/체크카드|데모/);
    const dom = new JSDOM(html, {
      url: origin + '/care/' + page,
      runScripts: 'outside-only',
      pretendToBeVisual: true,
    });
    t.after(() => dom.window.close());
    const w = dom.window;
    w.scrollTo = () => {};
    w.confirm = () => true;
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    w.HTMLDialogElement.prototype.close = function () {
      this.open = false;
      this.dispatchEvent(new w.Event('close'));
    };
    const jar = new Map();
    w.fetch = async (url, opt) => {
      const r = await mf.dispatchFetch(origin + url, {
        method: opt.method,
        body: opt.body,
        headers: { ...opt.headers, Origin: origin, Cookie: [...jar.values()].join('; ') },
      });
      const cookie = r.headers.get('Set-Cookie');
      if (cookie) jar.set(cookie.split('=')[0], cookie.split(';')[0]);
      return r;
    };
    const bundle = buildSync({
      bundle: true,
      write: false,
      entryPoints: [path.join(dir, js)],
      format: 'iife',
    });
    w.eval(bundle.outputFiles[0].text);
    const query = (s) => w.document.querySelector(s);
    const wait = async (predicate) => {
      for (let i = 0; i < 160; i++) {
        if (predicate()) return;
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
      throw new Error(
        'UI state not reached: ' + predicate.toString() + ' ' + query('.err')?.textContent,
      );
    };
    return { query, wait };
  }
  const { query: admin, wait: adminWait } = await screen('admin/index.html', 'admin/console.js');
  await adminWait(() => !admin('#login').hidden);
  admin('#login input').value = secret;
  admin('#login').requestSubmit();
  await adminWait(() => !admin('#console').hidden);
  admin('#add [name=name]').value = '검증매니저';
  admin('#add [name=hourly]').value = '18000';
  admin('#add [value=hospital]').checked = true;
  admin('#add').requestSubmit();
  await adminWait(() => admin('[data-manager]'));
  const { query: q, wait } = await screen('index.html', 'guardian.js');
  await wait(() => q('#serviceState').hidden);
  q('#random').click();
  assert.equal(q('#amount').textContent, '45,900원');
  q('[name=phone]').value = '01000000000';
  q('[name=agree]').checked = true;
  q('#reservation').requestSubmit();
  await wait(() => q('#history').textContent.includes('배정 대기'));
  admin('#refresh').click();
  await adminWait(() => admin('[data-state=confirmed]'));
  admin('[data-state=confirmed]').click();
  await adminWait(() => admin('[data-state=completed]'));
  q('#tab-home [data-quick=report]').click();
  await wait(() => q('#progress').textContent.includes('매니저 확정'));
  q('[data-tab-target=apps]').click();
  q('[data-cancel]').click();
  q('#confirm').click();
  await wait(() => !q('[data-cancel]'));
  assert.equal((await db.prepare('SELECT state FROM reservations').first()).state, 'cancelled');
  q('[data-tab-target=managers]').click();
  q('[data-book]').click();
  assert.equal(q('#amount').textContent, '54,000원');
  q('[name=phone]').value = '01000000000';
  q('[name=agree]').checked = true;
  q('#reservation').requestSubmit();
  await wait(() => q('#history').textContent.includes('배정 대기'));
  assert.equal(
    (await db.prepare("SELECT COUNT(*) AS n FROM reservations WHERE kind='direct'").first()).n,
    1,
  );
});
