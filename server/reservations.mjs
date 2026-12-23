// Only the booking application uses this route. No import or fallback to demo data.
const DAY = 86400000;
const regions = ['천안시 서북구', '천안시 동남구', '불당동', '신부동', '쌍용동'];
const services = {
  hospital: { name: '외래 병원 동행', hours: 3, rate: 18000 },
  meal: { name: '식사·생활 돌봄', hours: 2, rate: 18000 },
  care30: { name: '30일 케어 상담', hours: 1, rate: 22000 },
};
const consent = 'booking-v1';
const enc = new TextEncoder();
const token = () => crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', '');
const hex = (buffer) =>
  Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
const hash = async (value) => hex(await crypto.subtle.digest('SHA-256', enc.encode(value)));
const dayKST = (now, n) => new Date(now + n * DAY + 9 * 3600000).toISOString().slice(0, 10);
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
function check(ok, status = 400, message = '입력 내용을 확인해 주세요.') {
  if (!ok) throw new Problem(status, message);
}
function response(data, status = 200, cookie) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, private',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
    'Referrer-Policy': 'no-referrer',
  });
  if (cookie) headers.set('Set-Cookie', cookie);
  return new Response(JSON.stringify(data), { status, headers });
}
async function input(request) {
  check(/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type') || ''), 415);
  check(request.body && Number(request.headers.get('Content-Length') || 0) <= 4096, 413);
  const reader = request.body.getReader();
  let bytes = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (bytes.length + value.length > 4096) {
      await reader.cancel();
      throw new Problem(413, '요청이 너무 큽니다.');
    }
    bytes.push(...value);
  }
  try {
    const data = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes)));
    if (data && Object.getPrototypeOf(data) === Object.prototype) return data;
  } catch {}
  throw new Problem(400, '올바른 요청이 아닙니다.');
}
async function phoneCipher(secret, id, phone, open = false) {
  const raw = Uint8Array.from(atob(secret), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  const bytes = open ? Uint8Array.from(atob(phone), (c) => c.charCodeAt(0)) : null;
  const iv = open ? bytes.slice(0, 12) : crypto.getRandomValues(new Uint8Array(12));
  const params = { name: 'AES-GCM', iv, additionalData: enc.encode(id) };
  if (open) return new TextDecoder().decode(await crypto.subtle.decrypt(params, key, bytes.slice(12)));
  const ciphertext = await crypto.subtle.encrypt(params, key, enc.encode(phone));
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(ciphertext)));
}
function hours(kind, service) {
  return kind === 'random' && service === 'care30' ? 3 : services[service].hours;
}
function price(kind, service, m) {
  return kind === 'random'
    ? Math.round(services[service].rate * hours(kind, service) * 0.85)
    : m.hourly * hours(kind, service);
}
function eligible(m, region, service) {
  return (m.region === '천안시 전체' || m.region === region) && JSON.parse(m.services).includes(service);
}
const fields =
  'r.id,r.kind,r.service,r.region,r.day,r.slot,r.manager,m.name AS managerName,r.price,r.state,r.created,r.updated,r.version';
const join = ' FROM reservations r JOIN managers m ON m.id=r.manager ';
const readList = 'SELECT ' + fields + join;
const conflict = '이미 변경된 신청이거나 마감된 시간입니다. 새로고침 후 다시 확인해 주세요.';
async function handle({ request, env, waitUntil }) {
  const url = new URL(request.url);
  const method = request.method;
  const path = url.pathname.slice('/care/api/'.length);
  const secure = url.protocol === 'https:';
  check(secure || ['localhost', '127.0.0.1'].includes(url.hostname), 403);
  check(request.headers.get('X-Dahome') === '1' && !url.search, 403, '앱에서 다시 시도해 주세요.');
  const origin = request.headers.get('Origin');
  check((!origin && method === 'GET') || origin === url.origin, 403);
  const now = Date.now();
  const db = env.CARE_DB;
  const ready = Boolean(
    db &&
    env.CARE_OPEN === 'yes' &&
    env.ADMIN_PASSCODE?.length >= 24 &&
    /^[a-zA-Z0-9+/]{43}=$/.test(env.CARE_DATA_KEY || '') &&
    env.CARE_OPERATOR?.trim() &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(env.CARE_EMAIL || '') &&
    env.CARE_ORIGIN === url.origin,
  );
  const stmt = (sql, ...params) => (params.length ? db.prepare(sql).bind(...params) : db.prepare(sql));
  const first = (...args) => stmt(...args).first();
  const list = async (...args) => (await stmt(...args).all()).results;
  const cookieName = (role) => (secure ? '__Host-' : '') + 'dahome_' + role;
  const cookie = (role, value, age) =>
    cookieName(role) +
    '=' +
    value +
    '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
    age +
    (secure ? '; Secure' : '');
  function get(role) {
    const prefix = cookieName(role) + '=';
    const val = (request.headers.get('Cookie') || '')
      .split(/;\s*/)
      .find((c) => c.startsWith(prefix))
      ?.slice(prefix.length);
    return /^[0-9a-f]{64}$/.test(val || '') ? val : null;
  }
  async function rate(scope, max, interval) {
    const ip = request.headers.get('CF-Connecting-IP') || 'local';
    const bucket = await hash([env.CARE_DATA_KEY, scope, ip, Math.floor(now / interval)].join('|'));
    const hit = await first(
      'INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 WHERE hits<? RETURNING hits',
      bucket,
      now + interval,
      max,
    );
    check(hit, 429, '요청이 많습니다. 잠시 후 다시 시도해 주세요.');
  }
  if (path === 'bootstrap' && method === 'GET') {
    const dates = Array.from({ length: 30 }, (_, i) => dayKST(now, i + 1));
    const info = {
      ready,
      regions,
      services,
      dates,
      consent,
      operator: ready ? env.CARE_OPERATOR : '',
      email: ready ? env.CARE_EMAIL : '',
    };
    if (!ready) return response({ ...info, managers: [] });
    const managers = await list(
      'SELECT id,name,region,services,hourly FROM managers WHERE active=1 ORDER BY name',
    );
    const sid = get('guardian') || token();
    return response(
      { ...info, managers: managers.map((m) => ({ ...m, services: JSON.parse(m.services) })) },
      200,
      cookie('guardian', sid, 90 * 86400),
    );
  }
  check(ready, 503, '아직 예약을 받지 않습니다.');
  if (path === 'admin/login' && method === 'POST') {
    await rate('login', 6, 15 * 60000);
    const { password } = await input(request);
    const digest = (v) => crypto.subtle.digest('SHA-256', enc.encode(v));
    check(
      typeof password === 'string' &&
        crypto.subtle.timingSafeEqual(await digest(password), await digest(env.ADMIN_PASSCODE)),
      401,
      '인증에 실패했습니다.',
    );
    const sid = token();
    await stmt('INSERT INTO admin_sessions VALUES(?,?)', await hash(sid), now + 1800000).run();
    return response({ ok: true }, 200, cookie('admin', sid, 1800));
  }
  const admin = path.startsWith('admin/');
  const sid = get(admin ? 'admin' : 'guardian');
  check(sid, 401, '세션을 다시 열어 주세요.');
  const owner = await hash(sid);
  if (admin) {
    check(
      await first('SELECT 1 FROM admin_sessions WHERE digest=? AND expires>?', owner, now),
      401,
      '관리자 인증이 필요합니다.',
    );
    if (path === 'admin/logout' && method === 'POST') {
      await stmt('DELETE FROM admin_sessions WHERE digest=?', owner).run();
      return response({ ok: true }, 200, cookie('admin', '', 0));
    }
  }
  if (method !== 'GET') await rate(admin ? 'manage' : 'reserve', admin ? 90 : 12, 60000);
  if (path === 'applications' && method === 'GET') {
    return response({
      items: await list(
        readList + 'WHERE r.owner=? AND r.expires>? ORDER BY r.created DESC',
        owner,
        now,
      ),
    });
  }
  if (path === 'applications' && method === 'POST') {
    const b = await input(request);
    const { kind, service, region, day, slot, requestId, phone, quote } = b;
    const manager = kind === 'random' ? null : b.manager;
    check(
      ['direct', 'random'].includes(kind) &&
        Object.hasOwn(services, service) &&
        typeof service === 'string' &&
        regions.includes(region),
    );
    check(typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && ['am', 'pm'].includes(slot));
    check(typeof requestId === 'string' && uuid.test(requestId) && Number.isSafeInteger(quote));
    check(kind === 'random' || (typeof manager === 'string' && uuid.test(manager)));
    check(
      typeof phone === 'string' && /^010\d{8}$/.test(phone) && b.consent === consent,
      400,
      '보호자 휴대폰 번호와 동의를 확인해 주세요.',
    );
    const fingerprint = await hash(
      env.CARE_DATA_KEY +
        JSON.stringify([owner, requestId, kind, manager, service, region, day, slot, quote, phone]),
    );
    async function existing() {
      const item = await first(
        'SELECT ' +
          fields +
          ',r.request_hash' +
          join +
          'WHERE r.owner=? AND r.request_id=? AND r.expires>?',
        owner,
        requestId,
        now,
      );
      if (!item) return null;
      check(item.request_hash === fingerprint, 409, conflict);
      delete item.request_hash;
      return response({ item });
    }
    const replay = await existing();
    if (replay) return replay;
    check(
      day > dayKST(now, 0) &&
        day <= dayKST(now, 30) &&
        new Date(day + 'T00:00:00Z').toJSON()?.slice(0, 10) === day,
      400,
      '내일부터 30일 이내 날짜를 골라 주세요.',
    );
    const pool = await list(
      "SELECT * FROM managers m WHERE active=1 AND (? IS NULL OR m.id=?) AND NOT EXISTS (SELECT 1 FROM reservations r WHERE r.manager=m.id AND day=? AND slot=? AND state<>'cancelled') ORDER BY random()",
      manager,
      manager,
      day,
      slot,
    );
    const m = pool.find((row) => eligible(row, region, service));
    if (!m)
      return (
        (await existing()) ||
        response({ error: '가능한 매니저가 없습니다. 시간대나 날짜를 바꿔 주세요.' }, 409)
      );
    const amount = price(kind, service, m);
    check(quote === amount, 409, '예상 금액이 달라졌습니다. 새로고침 후 확인해 주세요.');
    const id = crypto.randomUUID();
    const encrypted = await phoneCipher(env.CARE_DATA_KEY, id, phone);
    const expiry = Date.parse(day + 'T00:00:00+09:00') + 31 * DAY;
    const insert = await stmt(
      'INSERT INTO reservations (id,owner,request_id,request_hash,kind,service,region,day,slot,manager,price,contact,consent,created,updated,expires) SELECT ?,?,?,?,?,?,?,?,?,id,?,?,?,?,?,? FROM managers WHERE id=? AND active=1 ON CONFLICT DO NOTHING',
      id,
      owner,
      requestId,
      fingerprint,
      kind,
      service,
      region,
      day,
      slot,
      amount,
      encrypted,
      consent,
      now,
      now,
      expiry,
      m.id,
    ).run();
    if (!insert.meta.changes) return (await existing()) || response({ error: conflict }, 409);
    return response({ item: await first(readList + 'WHERE r.id=?', id) }, 201);
  }
  const cancel = path.match(/^applications\/([a-f0-9-]+)\/cancel$/);
  if (cancel && method === 'POST') {
    const item = await first(
      "UPDATE reservations SET state='cancelled',contact=NULL,updated=?,version=version+1 WHERE id=? AND owner=? AND expires>? AND state IN ('pending','confirmed') RETURNING id",
      now,
      cancel[1],
      owner,
      now,
    );
    check(item, 409, '취소할 수 없는 신청입니다. 내 신청을 다시 확인해 주세요.');
    return response({ ok: true });
  }
  if (path === 'admin/managers' && method === 'POST') {
    const b = await input(request);
    check(typeof b.name === 'string' && /^[가-힣a-zA-Z][가-힣a-zA-Z ·]{1,19}$/.test(b.name.trim()));
    check(
      [...regions, '천안시 전체'].includes(b.region) &&
        Number.isInteger(b.hourly) &&
        b.hourly >= 1000 &&
        b.hourly <= 500000,
    );
    check(
      Array.isArray(b.services) &&
        b.services.length > 0 &&
        b.services.length <= 3 &&
        b.services.every((s) => typeof s === 'string' && Object.hasOwn(services, s)),
    );
    const id = crypto.randomUUID();
    await stmt(
      'INSERT INTO managers(id,name,services,region,hourly) VALUES(?,?,?,?,?)',
      id,
      b.name.trim(),
      JSON.stringify([...new Set(b.services)]),
      b.region,
      b.hourly,
    ).run();
    return response({ id }, 201);
  }
  const toggle = path.match(/^admin\/managers\/([a-f0-9-]+)$/);
  if (toggle && method === 'PATCH') {
    const { active } = await input(request);
    check(typeof active === 'boolean');
    check(
      await first('UPDATE managers SET active=? WHERE id=? RETURNING id', Number(active), toggle[1]),
      404,
    );
    return response({ ok: true });
  }
  if (path === 'admin/queue' && method === 'POST') {
    const { before } = await input(request);
    check(
      !before ||
        (Number.isSafeInteger(before.created) && typeof before.id === 'string' && uuid.test(before.id)),
    );
    const rows = await list(
      readList +
        'WHERE r.expires>? AND (r.created,r.id)<(?,?) ORDER BY r.created DESC,r.id DESC LIMIT 51',
      now,
      before?.created ?? now + 1,
      before?.id ?? 'z',
    );
    const managers = await list('SELECT * FROM managers ORDER BY active DESC,name');
    return response({
      managers: managers.map((m) => ({ ...m, services: JSON.parse(m.services) })),
      items: rows.slice(0, 50),
      more: rows.length > 50,
    });
  }
  const contact = path.match(/^admin\/applications\/([a-f0-9-]+)\/contact$/);
  if (contact && method === 'POST') {
    const row = await first(
      "SELECT id,contact FROM reservations WHERE id=? AND expires>? AND state IN ('confirmed','pending')",
      contact[1],
      now,
    );
    check(row?.contact, 404, '연락처 보관이 끝났습니다.');
    return response({ phone: await phoneCipher(env.CARE_DATA_KEY, row.id, row.contact, true) });
  }
  const update = path.match(/^admin\/applications\/([a-f0-9-]+)$/);
  if (update && method === 'PATCH') {
    const { state, manager, version } = await input(request);
    const item = await first('SELECT * FROM reservations WHERE id=? AND expires>?', update[1], now);
    check(item && item.version === version, 409, conflict);
    const transitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['confirmed', 'completed', 'cancelled'],
    };
    check(transitions[item.state]?.includes(state), 409, '현재 진행 단계에서는 변경할 수 없습니다.');
    const next = manager ?? item.manager;
    const terminal = state === 'cancelled' || state === 'completed';
    check(typeof next === 'string' && uuid.test(next));
    if (terminal) check(next === item.manager);
    if (state === 'completed')
      check(item.day <= dayKST(now, 0), 409, '방문일 전에는 완료 처리할 수 없습니다.');
    if (!terminal) {
      const m = await first('SELECT * FROM managers WHERE id=? AND active=1', next);
      check(
        m && eligible(m, item.region, item.service),
        409,
        '이 지역과 서비스를 담당하는 매니저를 선택해 주세요.',
      );
      check(
        price(item.kind, item.service, m) === item.price,
        409,
        '신청 금액이 달라지는 배정은 할 수 없습니다.',
      );
    }
    const changed = await stmt(
      'UPDATE OR IGNORE reservations SET state=?,manager=?,updated=?,version=version+1,contact=CASE WHEN ?=1 THEN NULL ELSE contact END WHERE id=? AND version=? AND (?=1 OR EXISTS(SELECT 1 FROM managers WHERE id=? AND active=1))',
      state,
      next,
      now,
      Number(terminal),
      item.id,
      version,
      Number(terminal),
      next,
    ).run();
    check(changed.meta.changes, 409, conflict);
    return response({ ok: true });
  }
  throw new Problem(404, '요청을 찾을 수 없습니다.');
}

export async function onRequest(context) {
  try {
    const result = await handle(context);
    const db = context.env.CARE_DB;
    if (db && (context.request.method !== 'GET' || Math.random() < 0.02)) {
      const now = Date.now();
      context.waitUntil(
        db
          .batch(
            ['admin_sessions', 'limits', 'reservations'].map((table) =>
              db.prepare('DELETE FROM ' + table + ' WHERE expires<=?').bind(now),
            ),
          )
          .catch(() => console.error('TTL cleanup failed')),
      );
    }
    return result;
  } catch (e) {
    if (e instanceof Problem) return response({ error: e.message }, e.status);
    // Never log bodies, database errors, cookies or phone numbers.
    console.error('Reservation service unavailable');
    return response({ error: '서버 연결을 확인하고 내 신청을 다시 조회해 주세요.' }, 503);
  }
}
