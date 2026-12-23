export const $ = (selector) => document.querySelector(selector);
export const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
  );
export const won = (n) => n.toLocaleString('ko-KR') + '원';
export const states = {
  pending: '배정 대기',
  confirmed: '매니저 확정',
  completed: '돌봄 완료',
  cancelled: '신청 취소',
};
export const slotText = (slot) => (slot === 'am' ? '오전 9시' : '오후 2시');
export function options(items, selected) {
  return items
    .map(
      ([key, label]) =>
        '<option value="' +
        esc(key) +
        '"' +
        (key === selected ? ' selected' : '') +
        '>' +
        esc(label) +
        '</option>',
    )
    .join('');
}
export async function api(path, body, method = body ? 'POST' : 'GET') {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 15000);
  try {
    const result = await fetch('/care/api/' + path, {
      method,
      credentials: 'same-origin',
      redirect: 'error',
      cache: 'no-store',
      headers: { 'X-Dahome': '1', 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      signal: abort.signal,
    });
    const data = await result.json();
    if (!result.ok)
      throw Object.assign(new Error(data.error || '요청을 처리하지 못했어요.'), {
        status: result.status,
      });
    return data;
  } catch (e) {
    if (e.status) throw e;
    throw new Error('서버 응답을 확인할 수 없어요. 연결을 확인하고 다시 조회해 주세요.');
  } finally {
    clearTimeout(timer);
  }
}
export function policy(config) {
  const who = config?.ready
    ? esc(config.operator) + ' · ' + esc(config.email)
    : '운영자와 문의처가 정해지기 전에는 신청을 받지 않습니다.';
  return (
    '<article class="policy"><h2>다홈 개인정보처리방침</h2><p>' +
    who +
    '</p>' +
    '<h3>신청할 때 받는 정보</h3><p>예약 확인과 일정 조율을 위해 보호자 휴대폰 번호, 희망 지역·일시, 돌봄 종류와 배정 정보를 처리합니다. 이름, 주소, 환자 기록이나 사진은 입력받지 않습니다.</p>' +
    '<h3>저장과 삭제</h3><p>예약 정보는 Cloudflare D1에 저장합니다. 연락처는 암호화하고 인증된 운영자만 조회합니다. 취소 또는 완료 시 연락처를 삭제합니다. 예약 정보는 방문일 다음 날부터 30일간 보관하고 만료 후 조회를 차단하며 서버 정리 작업으로 삭제합니다.</p>' +
    '<p>이 기기의 신청 내역을 구분하기 위해 마지막 접속부터 90일간 쿠키를 사용합니다. 요청 제한을 위해 접속 주소를 변환한 값을 일시적으로 사용합니다. 앱을 삭제해도 제출한 신청은 자동 취소되지 않습니다.</p>' +
    '<h3>선택과 문의</h3><p>동의를 거부할 수 있으며, 이 경우 신청이 어렵습니다. 내 신청에서 취소할 수 있습니다. 열람·정정·삭제 요청은 운영자에게 문의해 주세요.</p></article>'
  );
}
