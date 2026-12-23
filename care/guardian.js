import { $, esc, won, options, slotText, states, api, policy } from './common.js';
let config,
  region,
  filter = '',
  panel = 'home',
  loading = false,
  saving = false;
const dialog = $('#sheet');
const state = $('#serviceState');
const dateText = (d) => d.slice(5, 7) + '월 ' + d.slice(8, 10) + '일';
const notice =
  '예약을 신청하면 운영자가 보호자에게 연락해 일정을 확인합니다. 매니저 확정 전에는 방문이 보장되지 않습니다. 내 신청에서 취소하거나 진행 상황을 확인할 수 있습니다.';
function sheet(title, html) {
  dialog.innerHTML =
    '<header class="sheet-titlebar"><h2 id="sheetTitle">' +
    esc(title) +
    '</h2><button id="close" aria-label="닫기">×</button></header>' +
    html;
  $('#close').onclick = () => {
    if (!saving) dialog.close();
  };
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
dialog.addEventListener('cancel', (e) => {
  if (saving) e.preventDefault();
});
dialog.addEventListener('close', () => {
  dialog.replaceChildren();
});
function go(next) {
  if (saving) return;
  if (dialog.open) dialog.close();
  panel = next;
  for (const p of document.querySelectorAll('[data-panel]')) {
    p.hidden = p.dataset.panel !== next;
    p.classList.toggle('is-active', !p.hidden);
  }
  for (const b of document.querySelectorAll('[data-tab-target]')) {
    const active = b.dataset.tabTarget === next;
    b.classList.toggle('is-active', active);
    if (active) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  if (next === 'managers') renderManagers();
  if (next === 'apps' || next === 'report') history();
  window.scrollTo(0, 0);
}
function availability() {
  return config?.ready ? '현재 이 지역에 등록된 매니저가 없어요.' : '지금은 예약을 받지 않아요.';
}
function renderManagers() {
  $('#chooseRegion').textContent = region || '지역 선택';
  $('#filters').innerHTML = [
    ['', '전체'],
    ...Object.entries(config?.services || {}).map(([id, s]) => [id, s.name]),
  ]
    .map(
      ([id, name]) =>
        '<button data-filter="' +
        esc(id) +
        '" aria-pressed="' +
        (filter === id) +
        '">' +
        esc(name) +
        '</button>',
    )
    .join('');
  const rows = (config?.managers || []).filter(
    (m) =>
      (m.region === region || m.region === '천안시 전체') && (!filter || m.services.includes(filter)),
  );
  $('#roster').innerHTML =
    rows
      .map(
        (m) =>
          '<article class="panel"><div class="split"><h2>' +
          esc(m.name) +
          ' 매니저</h2><span class="status">' +
          esc(m.region) +
          '</span></div><p>' +
          m.services.map((id) => esc(config.services[id].name)).join(' · ') +
          '</p><p>시간당 ' +
          won(m.hourly) +
          '</p><button class="btn-primary btn-full" data-book="' +
          esc(m.id) +
          '">일정 선택하기</button></article>',
      )
      .join('') || '<div class="panel">' + availability() + '</div>';
}
function chooseRegion() {
  if (!config) return;
  sheet(
    '돌봄 지역 선택',
    '<div class="stack">' +
      config.regions
        .map((r) => '<button class="btn-soft" data-region="' + esc(r) + '">' + esc(r) + '</button>')
        .join('') +
      '</div>',
  );
}
function booking(manager) {
  if (!config?.ready || !config.managers.length)
    return sheet('돌봄 신청', '<p class="callout">' + availability() + '</p>');
  const ids = manager ? manager.services : Object.keys(config.services);
  const services = ids.map((id) => [id, config.services[id].name]);
  if (!manager) services.find(([id]) => id === 'care30')[1] = '30일 집중 케어 · 첫 방문';
  const dates = config.dates.map((day) => [day, dateText(day)]);
  sheet(
    manager ? manager.name + ' 매니저' : '빠른 랜덤 배정',
    '<form class="booking" id="reservation"><p class="hint">' +
      esc(region) +
      ' · ' +
      (manager ? '직접 신청' : '15% 할인') +
      '</p>' +
      '<label>서비스<select name="service">' +
      options(services, filter) +
      '</select></label>' +
      '<label>방문 희망일<select name="day">' +
      options(dates) +
      '</select></label>' +
      '<label>시간대<select name="slot"><option value="am">오전 9시</option><option value="pm">오후 2시</option></select></label>' +
      '<div class="split"><span class="hint" id="duration"></span><strong class="total" id="amount"></strong></div>' +
      '<label>보호자 휴대폰 번호<input required type="tel" inputmode="tel" name="phone" autocomplete="tel-national" maxlength="13" placeholder="010으로 시작하는 번호"></label>' +
      '<p class="hint">일정 조율을 위해 운영자가 연락드려요. 신청만으로 방문이 확정되지 않아요.</p>' +
      '<details><summary>개인정보 수집·이용 안내</summary>' +
      policy(config) +
      '</details>' +
      '<label class="check"><input type="checkbox" name="agree" required>예약에 필요한 정보 수집·이용에 동의합니다 (필수)</label>' +
      '<div role="alert" class="err"></div><button type="submit" class="btn-primary btn-full">예약 신청하기</button></form>',
  );
  const form = $('#reservation');
  let quote,
    requestId = crypto.randomUUID();
  const calculate = () => {
    const id = form.elements.service.value;
    const svc = config.services[id],
      hours = !manager && id === 'care30' ? 3 : svc.hours;
    const base = hours * (manager ? manager.hourly : svc.rate);
    quote = manager ? base : Math.round(base * 0.85);
    $('#duration').textContent = '예상 비용 · ' + hours + '시간' + (!manager ? ' · 15% 할인' : '');
    $('#amount').textContent = won(quote);
  };
  form.oninput = () => {
    requestId = crypto.randomUUID();
    calculate();
  };
  calculate();
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const data = Object.fromEntries(new FormData(form));
    const phone = data.phone.replace(/[-\s]/g, '');
    const error = form.querySelector('.err');
    if (!/^010\d{8}$/.test(phone)) {
      error.textContent = '휴대폰 번호 11자리를 확인해 주세요.';
      return;
    }
    saving = true;
    error.textContent = '';
    const submit = form.querySelector('[type=submit]');
    const payload = {
      requestId,
      manager: manager?.id,
      kind: manager ? 'direct' : 'random',
      region,
      service: data.service,
      day: data.day,
      slot: data.slot,
      quote,
      phone,
      consent: data.agree ? config.consent : null,
    };
    for (const control of form.elements) control.disabled = true;
    submit.textContent = '접수 확인 중…';
    try {
      const { item } = await api('applications', payload);
      if (!item?.id) throw new Error('신청 내역을 다시 확인해 주세요.');
      saving = false;
      go('apps');
    } catch (e) {
      error.textContent = e.message;
      for (const control of form.elements) control.disabled = false;
      submit.textContent = '다시 신청하기';
    } finally {
      saving = false;
    }
  };
}
function record(r, progress) {
  const active = ['pending', 'confirmed'].includes(r.state);
  return (
    '<article class="panel"><div class="split"><h2>' +
    esc(config.services[r.service].name) +
    '</h2><span class="status">' +
    esc(states[r.state]) +
    '</span></div>' +
    '<p>' +
    esc(r.day) +
    ' · ' +
    slotText(r.slot) +
    ' · ' +
    esc(r.region) +
    '</p>' +
    (['confirmed', 'completed'].includes(r.state) ? '<p>' + esc(r.managerName) + ' 매니저</p>' : '') +
    (progress
      ? '<p>' +
        {
          pending: '운영자가 방문 일정을 확인하고 있어요.',
          confirmed: '매니저와 일정이 확정됐어요.',
          completed: '방문 돌봄을 마쳤어요.',
          cancelled: '취소된 신청이에요.',
        }[r.state] +
        '</p>'
      : '<p>예상 비용 ' +
        won(r.price) +
        (r.kind === 'random' ? ' · 15% 할인' : '') +
        '</p><p class="hint">접수번호 ' +
        esc(r.id.slice(0, 8)) +
        '</p>' +
        (active
          ? '<button class="btn-danger-soft" data-cancel="' + esc(r.id) + '">신청 취소</button>'
          : '')) +
    '</article>'
  );
}
async function history() {
  if (loading) return;
  loading = true;
  try {
    const items = config?.ready ? (await api('applications')).items : [];
    for (const id of ['history', 'progress']) {
      const host = $('#' + id);
      const html =
        items.map((item) => record(item, id === 'progress')).join('') ||
        '<div class="panel">' +
          (config?.ready ? '아직 신청 내역이 없어요.' : '지금은 예약을 받지 않아요.') +
          '</div>';
      if (host.innerHTML !== html) host.innerHTML = html;
    }
  } catch (e) {
    for (const id of ['history', 'progress'])
      $('#' + id).innerHTML = '<p class="callout">' + esc(e.message) + '</p>';
  } finally {
    loading = false;
  }
}
function cancel(id) {
  sheet(
    '신청을 취소할까요?',
    '<p class="hint">취소하면 이 예약의 연락처는 삭제되고, 다시 이용하려면 새로 신청해야 해요.</p><div class="stack"><button class="btn-danger-soft" id="confirm">신청 취소하기</button><button class="btn-soft" id="keep">유지하기</button></div><p class="err" role="alert"></p>',
  );
  $('#keep').onclick = () => {
    if (!saving) dialog.close();
  };
  $('#confirm').onclick = async () => {
    if (saving) return;
    saving = true;
    try {
      await api('applications/' + id + '/cancel', {});
      dialog.close();
      await history();
    } catch (e) {
      dialog.querySelector('.err').textContent = e.message;
    } finally {
      saving = false;
    }
  };
}
async function start() {
  try {
    config = await api('bootstrap');
    region = config.regions[0];
    $('#region').textContent = region + ' ⌄';
    state.hidden = config.ready && config.managers.length > 0;
    state.textContent = config.ready
      ? '현재 예약 가능한 매니저가 없어요.'
      : '예약 준비 중입니다. 지금은 신청을 받지 않아요.';
    if (!state.hidden)
      state.insertAdjacentHTML('beforeend', ' <button class="plain" id="retry">다시 확인</button>');
  } catch {
    state.hidden = false;
    state.innerHTML =
      '예약 서버에 연결할 수 없어요. <button class="plain" id="retry">다시 시도</button>';
  }
  if (panel === 'managers') renderManagers();
}
document.addEventListener('click', (event) => {
  const b = event.target.closest('button');
  if (!b || saving) return;
  const d = b.dataset;
  if (d.tabTarget || d.open) {
    filter = '';
    go(d.tabTarget || d.open);
  }
  if ('quick' in d) {
    filter = d.quick;
    go(d.quick === 'report' ? 'report' : 'managers');
  }
  if ('filter' in d) {
    filter = d.filter;
    renderManagers();
  }
  if (b.id === 'region' || b.id === 'chooseRegion') chooseRegion();
  if (d.region) {
    region = d.region;
    $('#region').textContent = region + ' ⌄';
    dialog.close();
    renderManagers();
  }
  if (b.id === 'random') {
    filter = '';
    booking(null);
  }
  if (d.book) booking(config.managers.find((m) => m.id === d.book));
  if (d.cancel) cancel(d.cancel);
  if ('refresh' in d) history();
  if ('policy' in d) sheet('이용 안내', policy(config));
  if (b.id === 'notice') sheet('이용 안내', '<p class="hint">' + notice + '</p>' + policy(config));
  if (b.id === 'retry') start();
});
function sync() {
  if (!document.hidden && !dialog.open && ['apps', 'report'].includes(panel)) history();
}
document.addEventListener('visibilitychange', sync);
setInterval(sync, 15000);
document.documentElement.classList.add('js-ready');
requestAnimationFrame(() =>
  document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in-view')),
);
window.dahomeBack = () => {
  if (saving) return true;
  if (dialog.open) {
    dialog.close();
    return true;
  }
  if (panel !== 'home') {
    go('home');
    return true;
  }
  return false;
};
start();
