(() => {
  const install = document.getElementById('appInstall');
  const guide = document.getElementById('appGuide');
  const link = document.getElementById('appLink');
  const status = document.getElementById('appMessage');
  const url = new URL('/app/', location.origin).href;
  let prompt;
  let timer;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/app/sw.js', { scope: '/app/', updateViaCache: 'none' })
      .catch(() => { /* Private browsing may disable offline storage. The regular site still works. */ });
  }
  function say(message) {
    clearTimeout(timer);
    status.textContent = message;
    timer = setTimeout(() => { status.textContent = ''; }, 2600);
  }
  function explain(title, message, showUrl = false) {
    document.getElementById('guideTitle').textContent = title;
    document.getElementById('guideMessage').textContent = message;
    link.hidden = !showUrl;
    link.value = url;
    guide.showModal();
    if (showUrl) link.select();
  }
  document.getElementById('guideClose').onclick = () => guide.close();
  document.getElementById('appShare').onclick = async () => {
    // Share the clean URL, never a user's active form, session, or query parameters.
    if (navigator.share) {
      try {
        await navigator.share({ title: '다홈 · 돌봄 예약 체험', url });
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      say('시연 링크를 복사했어요');
    } catch {
      explain('시연 링크 공유', '아래 주소를 복사해 공유해 주세요.', true);
    }
  };
  install.hidden = !!navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    prompt = event;
  });
  window.addEventListener('appinstalled', () => {
    prompt = null;
    install.hidden = true;
    say('다홈을 설치했어요');
  });
  install.onclick = async () => {
    if (prompt) {
      const request = prompt;
      prompt = null;
      try {
        await request.prompt();
        await request.userChoice;
        return;
      } catch { /* Fall through to the browser-specific instructions. */ }
    }
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) {
      explain('홈 화면에 추가', 'Safari에서 이 주소를 열고 공유 메뉴에서 ‘홈 화면에 추가’를 선택하세요. ‘웹 앱으로 열기’가 보이면 켠 뒤 추가해 주세요.', true);
    } else if (/Android/.test(navigator.userAgent)) {
      explain('홈 화면에 추가', 'Chrome에서 이 주소를 열고 오른쪽 위 ⋮ 메뉴에서 ‘홈 화면에 추가’ 또는 ‘앱 설치’를 선택하세요.', true);
    } else {
      explain('다홈을 앱으로 열기', 'Chrome이나 Edge에서 주소창의 설치 아이콘을 누르세요. 휴대폰에서는 이 주소를 Safari 또는 Chrome으로 열어 홈 화면에 추가할 수 있어요.', true);
    }
  };

  // One history entry while inside the app. At home the browser can exit normally.
  const home = document.getElementById('tab-home');
  const hasLayer = () => guide.open || home.hidden ||
    !!document.querySelector('.sheet-overlay.is-open, #photoViewer:not([hidden]), #adminConsole:not([hidden])');
  let unwinding = false;
  function syncBack() {
    if (unwinding) return;
    if (hasLayer()) {
      if (!history.state?.dahomeLayer) history.pushState({dahomeLayer: true}, '', location.href);
    } else if (history.state?.dahomeLayer) {
      unwinding = true;
      history.back();
    }
  }
  window.addEventListener('popstate', () => {
    if (!unwinding && !history.state?.dahomeLayer) {
      if (guide.open) guide.close();
      else if (hasLayer()) window.dahomeBack?.();
    }
    unwinding = false;
    syncBack();
  });
  window.addEventListener('DOMContentLoaded', () => {
    const observer = new MutationObserver(syncBack);
    for (const element of [home, guide, document.getElementById('photoViewer'), document.getElementById('adminConsole')]) {
      observer.observe(element, {attributeFilter: ['hidden','open']});
    }
    observer.observe(document.getElementById('sheetRoot'), {subtree:true, childList:true, attributeFilter:['class']});
    syncBack();
  });
})();
