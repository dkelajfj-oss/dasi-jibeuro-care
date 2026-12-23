import { $, api, esc, options, states, slotText, won } from '../common.js';
let config,
  items = [],
  busy = false,
  expiry,
  phoneTimer;
function hideContact() {
  for (const el of document.querySelectorAll('[data-contact]')) el.textContent = '연락처 확인';
}
function lock() {
  clearTimeout(expiry);
  expiry = null;
  clearTimeout(phoneTimer);
  $('#console').hidden = true;
  $('#logout').hidden = true;
  $('#login').hidden = !config?.ready;
  $('#managers').replaceChildren();
  $('#queue').replaceChildren();
  $('#login').reset();
  $('#add').reset();
  items = [];
}
async function run(fn) {
  if (busy) return;
  busy = true;
  $('#error').textContent = '';
  try {
    await fn();
  } catch (e) {
    if (e.status === 401) lock();
    $('#error').textContent = e.message;
    window.scrollTo(0, 0);
  } finally {
    busy = false;
  }
}
function card(r, staff) {
  const active = ['pending', 'confirmed'].includes(r.state);
  const choices = staff.filter(
    (m) => m.active && m.services.includes(r.service) && [r.region, '천안시 전체'].includes(m.region),
  );
  const select = options(
    choices.map((m) => [m.id, m.name + ' · ' + won(m.hourly) + '/시간']),
    r.manager,
  );
  return (
    '<article class="panel" data-id="' +
    esc(r.id) +
    '"><div class="split"><h2>' +
    esc(config.services[r.service].name) +
    ' · ' +
    esc(r.id.slice(0, 8)) +
    '</h2><span class="status">' +
    states[r.state] +
    '</span></div>' +
    '<p>' +
    esc(r.day) +
    ' · ' +
    slotText(r.slot) +
    ' · ' +
    esc(r.region) +
    '</p>' +
    '<p>' +
    esc(r.managerName) +
    ' · ' +
    (r.kind === 'direct' ? '직접 신청' : '랜덤 배정') +
    ' · ' +
    won(r.price) +
    '</p>' +
    (active
      ? '<button class="plain" data-contact>연락처 확인</button>' +
        (select ? '<label>배정 매니저<select>' + select + '</select></label>' : '') +
        '<div class="split">' +
        (select
          ? '<button class="btn-primary" data-state="confirmed">' +
            (r.state === 'pending' ? '배정 확정' : '배정 변경') +
            '</button>'
          : '') +
        (r.state === 'confirmed'
          ? '<button class="btn-soft" data-state="completed">돌봄 완료</button>'
          : '') +
        '<button class="btn-danger-soft" data-state="cancelled">신청 취소</button></div>'
      : '') +
    '</article>'
  );
}
async function queue(before) {
  const result = await api('admin/queue', { before });
  $('#managers').innerHTML = result.managers
    .map(
      (m) =>
        '<div class="split"><p>' +
        esc(m.name) +
        ' · ' +
        esc(m.region) +
        ' · ' +
        won(m.hourly) +
        '</p><button class="plain" data-manager="' +
        esc(m.id) +
        '" data-enabled="' +
        m.active +
        '">' +
        (m.active ? '배정 중지' : '배정 재개') +
        '</button></div>',
    )
    .join('');
  items = result.items;
  $('#queue').innerHTML =
    items.map((item) => card(item, result.managers)).join('') ||
    '<p class="panel">아직 접수된 신청이 없습니다.</p>';
  $('#older').hidden = !result.more;
  $('#console').hidden = false;
  $('#logout').hidden = false;
  $('#login').hidden = true;
  if (!expiry) expiry = setTimeout(lock, 30 * 60000);
}
$('#login').onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    const password = e.target.elements.password.value;
    e.target.reset();
    await api('admin/login', { password });
    await queue();
  });
};
$('#logout').onclick = () =>
  run(async () => {
    lock();
    await api('admin/logout', {});
  });
$('#refresh').onclick = () => run(() => queue());
$('#older').onclick = () =>
  run(() => {
    const { created, id } = items.at(-1);
    return queue({ created, id });
  });
$('#add').onsubmit = (e) => {
  e.preventDefault();
  run(async () => {
    const form = new FormData(e.target);
    await api('admin/managers', {
      name: form.get('name'),
      hourly: Number(form.get('hourly')),
      region: form.get('region'),
      services: form.getAll('service'),
    });
    e.target.reset();
    await queue();
  });
};
$('#console').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.manager)
    run(async () => {
      await api('admin/managers/' + b.dataset.manager, { active: b.dataset.enabled !== '1' }, 'PATCH');
      await queue();
    });
  const panel = b.closest('[data-id]');
  if (!panel) return;
  const id = panel.dataset.id,
    record = items.find((r) => r.id === id);
  if ('contact' in b.dataset)
    run(async () => {
      clearTimeout(phoneTimer);
      hideContact();
      const data = await api('admin/applications/' + id + '/contact', {});
      if (!document.hidden) b.textContent = data.phone;
      phoneTimer = setTimeout(hideContact, 20000);
    });
  if (b.dataset.state)
    run(async () => {
      const state = b.dataset.state;
      const manager = state === 'confirmed' ? panel.querySelector('select').value : record.manager;
      if (!confirm('접수번호 ' + id.slice(0, 8) + ' · ' + states[state] + ' 처리할까요?')) return;
      await api('admin/applications/' + id, { state, manager, version: record.version }, 'PATCH');
      await queue();
    });
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hideContact();
});
window.addEventListener('pagehide', lock);
run(async () => {
  config = await api('bootstrap');
  if (!config.ready) throw new Error('예약 서버의 운영 설정을 확인해 주세요.');
  $('#regions').innerHTML = options(['천안시 전체', ...config.regions].map((r) => [r, r]));
  $('#services').insertAdjacentHTML(
    'beforeend',
    Object.entries(config.services)
      .map(
        ([id, s]) =>
          '<label class="check"><input type="checkbox" name="service" value="' +
          esc(id) +
          '">' +
          esc(s.name) +
          '</label>',
      )
      .join(''),
  );
  $('#login').hidden = false;
});
