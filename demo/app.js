(function () {
  'use strict';

  /* ============================================================
     유틸리티
  ============================================================ */
  var htmlEl = document.documentElement;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsRemove(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function lsGetJSON(k) { var raw = lsGet(k); if (raw == null) return null; try { return JSON.parse(raw); } catch (e) { return null; } }
  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function won(n) { return Number(n).toLocaleString('ko-KR') + '원'; }
  function wonShort(n) { return Number(n).toLocaleString('ko-KR'); }

  var DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  var TODAY = startOfDay(new Date());
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function isoDate(d) {
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }
  function dateLabel(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DAY_NAMES[d.getDay()] + ')'; }
  function dateCompact(d) { return (d.getMonth() + 1) + '.' + d.getDate(); }
  function nowStamp() {
    var n = new Date();
    var h = String(n.getHours()).padStart(2, '0');
    var min = String(n.getMinutes()).padStart(2, '0');
    return (n.getMonth() + 1) + '월 ' + n.getDate() + '일 ' + h + ':' + min;
  }
  function newId() { return 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /* ============================================================
     웹과 웹뷰용 아이콘. 호스트에 sprite가 있으면 그대로 사용한다.
  ============================================================ */
  var FALLBACK_GLYPHS = {
    wallet: '<rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 9V6a2 2 0 0 1 1.6-2L17 2.5V6M21 11h-4a2 2 0 1 0 0 4h4"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M9.5 19.5v-5.5h5v5.5"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    bell: '<path d="M18 15.5V10a6 6 0 1 0-12 0v5.5L4.5 18h15L18 15.5Z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
    'map-pin': '<path d="M12 21s6.5-5.4 6.5-10.5a6.5 6.5 0 1 0-13 0C5.5 15.6 12 21 12 21Z"/><circle cx="12" cy="10.5" r="2.3"/>',
    'chevron-down': '<path d="m6 9.5 6 6 6-6"/>',
    'chevron-right': '<path d="m9.5 6 6 6-6 6"/>',
    'chevron-left': '<path d="m14.5 6-6 6 6 6"/>',
    'arrow-right': '<path d="M4.5 12h15"/><path d="m13.5 6 6 6-6 6"/>',
    'arrow-left': '<path d="M19.5 12h-15"/><path d="m10.5 6-6 6 6 6"/>',
    calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    star: '<path d="m12 3.8 2.6 5.3 5.9.9-4.3 4.1 1 5.9-5.2-2.8L6.8 20l1-5.9L3.5 10l5.9-.9L12 3.8Z"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    'check-circle': '<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.3 2.6 2.6 5-5.4"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    repeat: '<path d="M4 12a8 8 0 0 1 13.6-5.7L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.6 5.7L4 15.5"/><path d="M4 20v-4.5h4.5"/>',
    list: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 9h6M9 13h6M9 17h4"/>',
    user: '<circle cx="12" cy="8" r="3.8"/><path d="M4.8 20c.6-3.7 3.5-5.8 7.2-5.8s6.6 2.1 7.2 5.8"/>',
    utensils: '<path d="M6 3v8M8.5 3v8M6 11a2.5 2.5 0 0 0 5 0M8.5 11v10"/><path d="M16 3c-1.8 2-2.5 4.5-2.5 7 0 1.5 1 2.5 2.5 2.5h1V21"/>',
    moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8.5 8.5 0 1 0 10 10Z"/>',
    droplet: '<path d="M12 3.5s6 6.2 6 10.5a6 6 0 0 1-12 0C6 9.7 12 3.5 12 3.5Z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M2.5 12H5M19 12h2.5M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.8h.01"/>',
    heart: '<path d="M12 20s-7-4.3-7-9.6A4.2 4.2 0 0 1 12 7.5a4.2 4.2 0 0 1 7 2.9c0 5.3-7 9.6-7 9.6Z"/>',
    'shopping-bag': '<path d="M5 8h14l-1 12.5H6L5 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    'trending-up': '<path d="m4 16 5.5-5.5 3.5 3.5L20 7"/><path d="M15 7h5v5"/>'
  };
  function initFallbackGlyphs() {
    if (document.getElementById('glyph-home')) return;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    var out = '';
    Object.keys(FALLBACK_GLYPHS).forEach(function (name) {
      out += '<symbol id="glyph-' + name + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + FALLBACK_GLYPHS[name] + '</symbol>';
    });
    svg.innerHTML = out;
    document.body.insertBefore(svg, document.body.firstChild);
  }

  /* ============================================================
     데이터
  ============================================================ */
  var REGIONS = [
    { name: '천안시 서북구', desc: '단국대병원 · 불당·백석 권역' },
    { name: '천안시 동남구', desc: '순천향대병원 · 천안충무병원 권역' },
    { name: '불당동', desc: '불당동 · 단국대병원 인근' },
    { name: '신부동', desc: '신부동 · 두정동 권역' },
    { name: '쌍용동', desc: '쌍용동 · 봉명동 권역' }
  ];
  var DEFAULT_REGION = '천안시 서북구';

  var SERVICES = {
    hospital: { id: 'hospital', label: '외래 동행 3시간', short: '외래 병원 동행', hours: 3, desc: '병원 접수·진료·수납·귀가까지 동행' },
    meal: { id: 'meal', label: '식사·생활 2시간', short: '식사·생활 돌봄', hours: 2, desc: '식사 준비·복약 확인·가벼운 생활 돌봄' },
    care30: { id: 'care30', label: '30일 집중 케어 상담', short: '30일 집중 케어', hours: 1, desc: '퇴원 후 30일 돌봄 계획 상담' }
  };
  var SERVICE_ORDER = ['hospital', 'meal', 'care30'];

  var RANDOM_SERVICES = {
    hospital: { id: 'hospital', label: '외래 동행 3시간', baseUnit: 18000, hours: 3, desc: '기준 정가 · 시간당 18,000원 × 3시간' },
    meal: { id: 'meal', label: '식사·생활 돌봄 2시간', baseUnit: 18000, hours: 2, desc: '기준 정가 · 시간당 18,000원 × 2시간' },
    care30: { id: 'care30', label: '30일 집중 케어', baseUnit: 22000, hours: 3, desc: '첫 방문 3시간 + 30일 케어플랜 · 시간당 22,000원 기준' }
  };
  var RANDOM_SERVICE_ORDER = ['hospital', 'meal', 'care30'];

  var SLOT_DEFS = [
    { id: 'tomorrowAm', label: '내일 오전 9:00', short: '내일 오전', period: '오전', timeText: '오전 9:00', dayOffset: 1 },
    { id: 'tomorrowPm', label: '내일 오후 2:00', short: '내일 오후', period: '오후', timeText: '오후 2:00', dayOffset: 1 },
    { id: 'dayafterAm', label: '모레 오전 9:00', short: '모레 오전', period: '오전', timeText: '오전 9:00', dayOffset: 2 },
    { id: 'dayafterPm', label: '모레 오후 2:00', short: '모레 오후', period: '오후', timeText: '오후 2:00', dayOffset: 2 }
  ];
  function getSlot(id) { for (var i = 0; i < SLOT_DEFS.length; i++) if (SLOT_DEFS[i].id === id) return SLOT_DEFS[i]; return null; }

  var MANAGERS = [
    {
      id: 'kim', name: '김순자', age: 58, role: '요양보호사 1급',
      rating: 4.9, reviews: 42, hourly: 18000, career: 9, responseRate: 98, revisitRate: 87,
      area: '서북구 불당동', hospitals: ['단국대병원', '순천향대병원'],
      tagline: '단국대병원·순천향대병원 외래 동행 전문',
      services: ['hospital', 'meal', 'care30'],
      slots: ['tomorrowAm', 'dayafterAm', 'dayafterPm'],
      verified: true,
      intro: '9년 동안 퇴원 직후 어르신의 병원 동행과 식사·복약 관리를 해왔습니다. 이동이 불편하신 어르신의 보행 속도에 맞춰 천천히 함께 걷고, 진료 내용은 보호자에게 빠짐없이 정리해 전해드립니다.',
      reviewList: [
        { who: '이** 님', rating: 5, text: '접수부터 수납까지 꼼꼼하게 챙겨주셔서 멀리서도 마음이 놓였어요.' },
        { who: '김** 님', rating: 5, text: '어머니께서 매니저님을 편하게 여기셔서 다음 외래도 부탁드리려고요.' }
      ],
      avatar: { bg: '#E8E3D8', outfit: '#4F7C63', shirt: '#FAF5EA', skin: '#F5CDB0', skinShade: '#E8B999', hair: '#584237', hairLine: '#3E2F27', style: 'perm', glasses: false }
    },
    {
      id: 'park', name: '박미영', age: 54, role: '간호조무사',
      rating: 4.8, reviews: 29, hourly: 19000, career: 7, responseRate: 96, revisitRate: 84,
      area: '동남구 청당동', hospitals: ['단국대병원', '천안충무병원'],
      tagline: '식사·복약 체크 꼼꼼 케어',
      services: ['hospital', 'meal'],
      slots: ['tomorrowAm', 'tomorrowPm', 'dayafterAm'],
      verified: true,
      intro: '간호조무사로 병동에서 일한 경험을 살려 식사량과 복약 시간을 꼼꼼하게 기록합니다. 식성이 까다로운 어르신도 편하게 드실 수 있도록 부드러운 반찬과 죽을 직접 준비해드립니다.',
      reviewList: [
        { who: '박** 님', rating: 5, text: '약 먹는 시간을 놓치지 않게 챙겨주셔서 정말 든든했어요.' },
        { who: '최** 님', rating: 4, text: '반찬을 어머니 입맛에 맞게 잘 준비해주셨어요.' }
      ],
      avatar: { bg: '#E7E4DB', outfit: '#C7A885', shirt: '#FFF9F0', skin: '#F6D0B4', skinShade: '#E9B999', hair: '#4E392E', hairLine: '#35261F', style: 'bob', glasses: false }
    },
    {
      id: 'lee', name: '이정숙', age: 61, role: '요양보호사 1급',
      rating: 4.9, reviews: 51, hourly: 19000, career: 11, responseRate: 99, revisitRate: 90,
      area: '서북구 두정동', hospitals: ['순천향대병원', '천안충무병원'],
      tagline: '순천향대·충무병원 외래 동행 베테랑',
      services: ['hospital', 'meal', 'care30'],
      slots: ['tomorrowAm', 'tomorrowPm', 'dayafterAm'],
      verified: true,
      intro: '11년 경력으로 순천향대병원과 천안충무병원의 진료 동선을 익숙하게 안내해드립니다. 휠체어 이동과 검사 전후 주의사항까지 세심하게 챙기며, 퇴원 후 30일 회복 관리도 함께 돕습니다.',
      reviewList: [
        { who: '이** 님', rating: 5, text: '병원 층별 이동 동선을 훤히 아셔서 진료가 정말 빨리 끝났어요.' },
        { who: '정** 님', rating: 5, text: '어르신께 항상 다정하게 말 걸어주셔서 표정이 밝아지셨어요.' }
      ],
      avatar: { bg: '#E4E8E1', outfit: '#5A8B88', shirt: '#FAF6EE', skin: '#F3C9AB', skinShade: '#E3B08F', hair: '#4E4038', hairLine: '#332922', style: 'short', glasses: true }
    },
    {
      id: 'choi', name: '최영희', age: 49, role: '사회복지사',
      rating: 4.7, reviews: 18, hourly: 22000, career: 6, responseRate: 95, revisitRate: 82,
      area: '동남구 원성동', hospitals: ['단국대병원', '순천향대병원'],
      tagline: '퇴원 후 30일 집중 케어·복약 관리',
      services: ['hospital', 'care30'],
      slots: ['tomorrowPm', 'dayafterAm', 'dayafterPm'],
      verified: true,
      intro: '사회복지사로서 퇴원 후 첫 한 달의 생활 회복 계획을 함께 세웁니다. 복약·식사·재활 일정을 정리한 30일 케어플랜을 만들어 가족과 매니저가 같은 계획을 두고 돌볼 수 있게 돕습니다.',
      reviewList: [
        { who: '한** 님', rating: 5, text: '케어 일정표를 만들어 주셔서 가족 모두가 같은 내용을 알고 움직일 수 있었어요.' },
        { who: '오** 님', rating: 4, text: '복약 시간이 규칙적으로 잡혀서 어머니 기력이 좋아지셨어요.' }
      ],
      avatar: { bg: '#EEE4DA', outfit: '#9A625C', shirt: '#FBF5EB', skin: '#F6D0B5', skinShade: '#E7B899', hair: '#3D2F29', hairLine: '#2B201C', style: 'sidebob', glasses: false }
    },
    {
      id: 'han', name: '한지혜', age: 37, role: '간호조무사',
      rating: 5.0, reviews: 14, hourly: 20000, career: 5, responseRate: 100, revisitRate: 88,
      area: '서북구 신부동', hospitals: ['단국대병원', '천안충무병원'],
      tagline: '단국대병원 외래 동행·재활 보행 보조',
      services: ['hospital', 'meal'],
      slots: ['tomorrowAm', 'dayafterAm'],
      verified: true,
      intro: '정형외과·재활의학과 외래 동행이 많아 보행 보조와 낙상 예방에 세심합니다. 밝고 편하게 말벗이 되어드리고, 보호자께는 사진과 메모로 하루의 변화를 알려드립니다.',
      reviewList: [
        { who: '권** 님', rating: 5, text: '무릎 수술 후 보행 연습을 정말 안전하게 도와주셨어요.' },
        { who: '서** 님', rating: 5, text: '보호자에게 사진으로 중간중간 알려주셔서 안심됐어요.' }
      ],
      avatar: { bg: '#E4EBE3', outfit: '#5F8E75', shirt: '#FBF8F1', skin: '#F7D3B8', skinShade: '#E9BB9C', hair: '#2F2825', hairLine: '#211B18', style: 'long', glasses: false, earrings: true }
    },
    {
      id: 'oh', name: '오경숙', age: 63, role: '요양보호사 1급',
      rating: 4.8, reviews: 36, hourly: 18000, career: 8, responseRate: 97, revisitRate: 86,
      area: '서북구 쌍용동', hospitals: ['천안충무병원', '순천향대병원'],
      tagline: '천안충무병원 동행·집밥 식사 준비 전문',
      services: ['hospital', 'meal', 'care30'],
      slots: ['tomorrowPm', 'dayafterAm', 'dayafterPm'],
      verified: true,
      intro: '8년 동안 집밥처럼 정갈한 식사를 준비해왔습니다. 천안충무병원 외래 동행에도 자주 함께하며, 어르신이 좋아하시는 반찬을 기억해 두었다가 다음 방문에 맞춰 준비합니다.',
      reviewList: [
        { who: '윤** 님', rating: 5, text: '어머니가 집밥 같다며 잘 드셔서 정말 기뻤어요.' },
        { who: '백** 님', rating: 4, text: '병원 동행 때마다 꼼꼼하게 메모해 주셔서 좋았어요.' }
      ],
      avatar: { bg: '#EAE5D8', outfit: '#7B7B58', shirt: '#FAF4E7', skin: '#F2C7A7', skinShade: '#E1B08D', hair: '#A09A91', hairLine: '#6E6962', style: 'permGrey', glasses: false }
    }
  ];
  function getManager(id) { for (var i = 0; i < MANAGERS.length; i++) if (MANAGERS[i].id === id) return MANAGERS[i]; return null; }

  var REVIEWS = [
    { rating: 4.9, tag: '30일 집중 케어', quote: '퇴원 후 혼자 계실 때 걱정이 많았는데, 매일 식사와 약을 챙겨주시고 사진으로 알려주셔서 안심됐어요.', author: '이** 님 · 천안시 서북구', when: '2026.11 이용' },
    { rating: 5.0, tag: '외래 병원 동행', quote: '단국대병원 정형외과 외래에 동행해 주셨어요. 접수부터 귀가까지 안전하게 모셔다 주셔서 감사했습니다.', author: '박** 님 · 천안시 동남구', when: '2026.11 이용' },
    { rating: 4.8, tag: '식사·생활 돌봄', quote: '무릎 수술 후 첫 주가 제일 걱정이었는데, 식사 준비와 재활 보행을 꼼꼼히 도와주셨어요.', author: '최** 님 · 불당동', when: '2026.10 이용' },
    { rating: 4.9, tag: '가족 안심 리포트', quote: '안심 리포트에서 오늘 어머니가 얼마나 드시고 약 드셨는지 한눈에 보여서, 출근 중에도 마음이 놓여요.', author: '김** 님 · 신부동', when: '2026.11 이용' }
  ];

  var TRUST_STEPS = [
    { title: '실명·본인 확인', desc: '신분증과 얼굴 대조로 등록된 본인인지 확인합니다.' },
    { title: '범죄·성범죄 이력 조회', desc: '경찰청에 조회해 범죄·성범죄 이력이 없는지 확인합니다.' },
    { title: '노인학대 이력 조회', desc: '노인학대 이력이 없는지 정기적으로 조회합니다.' },
    { title: '자격증 진위 확인', desc: '요양보호사·간호조무사·사회복지사 자격증이 실제로 발급된 것인지 발급 기관에서 확인합니다.' },
    { title: '경력 3년 이상 검증', desc: '이전 근무처에 전화하고 서류로 돌봄 경력을 확인합니다.' },
    { title: '건강검진·결핵 검사', desc: '최근 1년 안에 받은 건강검진과 결핵 검사 결과를 확인합니다.' },
    { title: '인성·상황 판단 면접', desc: '돌봄 상황 면접과 인성 평가를 통과한 분만 등록합니다.' },
    { title: '표준 교육 10시간 이수', desc: '치매·욕창·낙상 예방과 응급 대처 교육을 마쳐야 활동할 수 있습니다.' },
    { title: '배상책임보험 가입', desc: '돌봄 중 생길 수 있는 사고에 대비해 배상책임보험에 가입합니다.' },
    { title: '6개월 정기 재검증', desc: '인증 후에도 6개월마다 이력과 건강 상태를 다시 확인합니다.' }
  ];

  var NOTICE_ITEMS = [
    { icon: 'clock', title: '상담 · 이용 시간', text: '상담은 매일 07:00 – 22:00, 연중무휴로 받고 있어요. 방문 돌봄은 신청한 날짜와 시간대에 매니저가 찾아갑니다.' },
    { icon: 'wallet', title: '결제 · 취소 안내', text: '예상 비용은 신청할 때 미리 확인할 수 있고, 실제 결제는 돌봄이 끝난 뒤에 해요. 방문 12시간 전까지는 무료로 취소할 수 있어요.' },
    { icon: 'heart', title: '안심 보장', text: '모든 매니저는 10단계 신원·건강 인증을 마쳤고 배상책임보험에도 가입했어요. 돌봄 중 문제가 생기면 다홈 고객센터가 끝까지 맡아 해결해 드려요.' },
    { icon: 'lock', title: '개인정보 보호', text: '보호자와 어르신 정보는 돌봄 매칭과 리포트 제공에만 써요. 매니저에게는 꼭 필요한 정보만 전달해요.' }
  ];

  /* ============================================================
     결제 (토스페이 시뮬레이션)
  ============================================================ */
  var PAY_METHODS = [
    { id: 'tosspay', name: '토스페이', tag: '추천 · 간편결제', recommend: true, desc: '토스 비밀번호만 입력하면 바로 결제', btnPrefix: '토스페이로', btnVerb: '결제하기', shortLabel: '토스페이' },
    { id: 'card', name: '신용/체크카드', tag: '', recommend: false, desc: '등록한 카드로 안전하게 결제', btnPrefix: '신용/체크카드로', btnVerb: '결제하기', shortLabel: '신용/체크카드' },
    { id: 'postpaid', name: '현장/후불 결제', tag: '30일 케어 상담용', recommend: false, desc: '방문 후 현장에서 결제해요', btnPrefix: '현장/후불 결제로', btnVerb: '신청하기', shortLabel: '현장/후불 결제' }
  ];
  function getPayMethod(id) {
    for (var i = 0; i < PAY_METHODS.length; i++) if (PAY_METHODS[i].id === id) return PAY_METHODS[i];
    return PAY_METHODS[0];
  }
  function genApprovalNo() {
    return String(Math.floor(10000000 + Math.random() * 90000000));
  }
  function fmtDateTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function saveAppRecord(app) {
    var copy = {};
    for (var k in app) {
      if (Object.prototype.hasOwnProperty.call(app, k) && k !== '_key') copy[k] = app[k];
    }
    lsSet('dahome_app_' + copy.id, JSON.stringify(copy));
  }
  function payStepHtml(order, payMethodId) {
    var pm = getPayMethod(payMethodId);
    var orderRows =
      '<div class="pay-row"><dt>서비스</dt><dd>' + esc(order.serviceName) + '</dd></div>' +
      '<div class="pay-row"><dt>매니저</dt><dd>' + esc(order.managerLabel) + '</dd></div>' +
      '<div class="pay-row"><dt>일정</dt><dd>' + esc(order.scheduleText) + '</dd></div>' +
      '<div class="pay-row"><dt>정가</dt><dd>' + won(order.basePrice) + '</dd></div>' +
      '<div class="pay-row' + (order.discount > 0 ? ' pay-row--discount' : '') + '"><dt>랜덤 배정 15% 할인</dt><dd>' + (order.discount > 0 ? '-' + won(order.discount) : '해당 없음') + '</dd></div>';

    var methodsHtml = PAY_METHODS.map(function (p) {
      var sel = p.id === payMethodId;
      var logo = p.id === 'tosspay'
        ? '<span class="pay-method-logo pay-method-logo--toss" aria-hidden="true">t</span>'
        : (p.id === 'card'
          ? '<span class="pay-method-logo pay-method-logo--card" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 9.5h18" stroke="currentColor" stroke-width="1.8"/></svg></span>'
          : '<span class="pay-method-logo pay-method-logo--cash" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></span>');
      return '<button type="button" class="pay-method' + (sel ? ' is-selected' : '') + '" data-pay-method="' + p.id + '" role="radio" aria-checked="' + (sel ? 'true' : 'false') + '">' +
        '<span class="service-radio"><svg class="glyph" aria-hidden="true"><use href="#glyph-check"></use></svg></span>' +
        '<span class="pay-method-info"><span class="pay-method-name">' + esc(p.name) +
          (p.tag ? '<span class="pay-method-tag' + (p.recommend ? ' is-recommend' : '') + '">' + esc(p.tag) + '</span>' : '') +
        '</span><span class="pay-method-desc">' + esc(p.desc) + '</span></span>' +
        logo +
      '</button>';
    }).join('');

    var btnLabel = pm.btnPrefix + ' ' + won(order.final) + ' ' + pm.btnVerb;
    return {
      title: '결제 수단 선택',
      body:
        '<button type="button" class="pay-back" data-pay-back><svg class="glyph gf-15" aria-hidden="true"><use href="#glyph-arrow-left"></use></svg>신청 내용으로 돌아가기</button>' +
        '<section class="pay-order" aria-label="주문 요약">' +
          '<p class="pay-order-title">주문 요약</p>' +
          '<dl class="pay-order-rows">' + orderRows + '</dl>' +
          '<div class="pay-total"><span>최종 결제 금액</span><strong>' + won(order.final) + '</strong></div>' +
        '</section>' +
        '<div class="pay-method-list" role="radiogroup" aria-label="결제 수단 선택">' + methodsHtml + '</div>' +
        '<p class="sheet-disclaimer">' + (pm.id === 'postpaid' ? '현장/후불 결제는 30일 케어 상담 때 고르는 방식이에요. 방문 후 현장에서 결제해요.' : '결제 버튼을 누르면 ' + won(order.final) + '이 결제돼요. (시연용)') + '</p>',
      footer:
        '<button type="button" class="btn-primary btn-full pay-submit-btn" data-pay-submit>' +
          '<span>' + esc(btnLabel) + '</span>' +
          '<svg class="glyph gf-18 cta-arrow" aria-hidden="true"><use href="#glyph-arrow-right"></use></svg>' +
        '</button>' +
        '<p class="foot-note"><svg class="glyph gf-13" aria-hidden="true"><use href="#glyph-info"></use></svg> 시연용 결제 화면 · 실제 금액이 청구되지 않아요</p>'
    };
  }
  function processingHtml(pm, order) {
    var postpaid = pm.id === 'postpaid';
    return '<div class="pay-processing" role="status" aria-live="polite">' +
      '<div class="pay-spinner" aria-hidden="true"></div>' +
      '<h3 class="pay-processing-title">' + (postpaid ? '신청을 받고 있어요' : '결제하고 있어요') + '</h3>' +
      '<p class="pay-processing-desc">' + esc(pm.name) + '로 ' + won(order.final) + (postpaid ? ' 신청을 접수하고 있어요…' : '을 결제하고 있어요…') + '</p>' +
    '</div>';
  }
  function receiptHtml(app) {
    var pmId = app.paymentMethod || 'tosspay';
    var pm = getPayMethod(pmId);
    var label = app.paymentMethodLabel || pm.shortLabel;
    var canceled = app.paymentStatus === 'canceled';
    var postpaid = app.paymentStatus === 'postpaid';
    var stateLabel = canceled ? '결제취소' : (postpaid ? '접수 완료' : '결제 완료');
    var brandLabel = pmId === 'tosspay' ? '토스페이' : (postpaid ? '다홈 접수' : '카드 결제');
    var markHtml = pmId === 'tosspay'
      ? '<span class="toss-mark" aria-hidden="true">t</span>'
      : '<span class="toss-mark toss-mark--plain" aria-hidden="true">₩</span>';
    var rows = '';
    rows += '<div class="tr-row"><dt>결제수단</dt><dd>' + esc(label) + '</dd></div>';
    if (!postpaid && app.approvalNo) rows += '<div class="tr-row"><dt>승인번호</dt><dd class="tr-mono">' + esc(app.approvalNo) + '</dd></div>';
    rows += '<div class="tr-row"><dt>' + (postpaid ? '결제 예정 금액' : '결제금액') + '</dt><dd>' + won(app.price) + '</dd></div>';
    if (!canceled && !postpaid && app.paidAt) rows += '<div class="tr-row"><dt>결제일시</dt><dd>' + esc(fmtDateTime(app.paidAt)) + '</dd></div>';
    if (canceled && app.paymentCanceledAt) rows += '<div class="tr-row"><dt>취소일시</dt><dd>' + esc(fmtDateTime(app.paymentCanceledAt)) + '</dd></div>';
    rows += '<div class="tr-row"><dt>이용 서비스</dt><dd>' + esc(app.serviceName || '') + '</dd></div>';
    rows += '<div class="tr-row"><dt>매니저</dt><dd>' + esc(app.managerName || '') + ' 매니저' + (app.kind === 'random' ? ' <small>빠른 랜덤 배정</small>' : '') + '</dd></div>';
    rows += '<div class="tr-row"><dt>일정</dt><dd>' + esc(app.scheduleText || '') + '</dd></div>';
    if (app.kind === 'random' || app.saved > 0) {
      rows += '<div class="tr-row"><dt>정가</dt><dd><s>' + won(app.basePrice) + '</s></dd></div>';
      rows += '<div class="tr-row tr-row--discount"><dt>랜덤 배정 15% 할인</dt><dd>-' + won(app.saved) + '</dd></div>';
    }
    var heroIcon = canceled
      ? '<path d="M8 8l8 8M16 8l-8 8" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>'
      : '<path d="m5.5 12.5 4.2 4.2 8.8-9.4" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>';
    return '<div class="toss-receipt' + (canceled ? ' is-canceled' : (postpaid ? ' is-postpaid' : '')) + '">' +
      '<div class="toss-receipt__top">' +
        '<span class="toss-receipt__brand">' + markHtml + esc(brandLabel) + '</span>' +
        '<span class="toss-receipt__state">' + stateLabel + '</span>' +
      '</div>' +
      '<div class="toss-receipt__hero">' +
        '<div class="receipt-check" aria-hidden="true"><svg viewBox="0 0 24 24">' + heroIcon + '</svg></div>' +
        '<h3 class="receipt-title">' + stateLabel + '</h3>' +
        '<p class="receipt-amount">' + won(app.price) + '</p>' +
        '<p class="receipt-desc">' + esc(app.serviceName || '') + ' · ' + esc(app.managerName || '') + ' 매니저</p>' +
      '</div>' +
      '<dl class="toss-receipt__rows">' + rows + '</dl>' +
      '<p class="receipt-note">' + (canceled ? '결제가 취소돼 금액이 청구되지 않아요. (시연용)' : (postpaid ? '방문 후 현장에서 결제해요. (시연용)' : '시연용이라 실제 금액은 청구되지 않아요.')) + '</p>' +
    '</div>';
  }
  function paymentBadgeHtml(app) {
    if (app.paymentStatus === 'paid') {
      var label = app.paymentMethodLabel || '토스페이';
      var cls = app.paymentMethod === 'tosspay' ? ' status-badge--toss' : '';
      return '<span class="status-badge status-badge--paid' + cls + '">결제완료 · ' + esc(label) + '</span>';
    }
    if (app.paymentStatus === 'canceled') {
      return '<span class="status-badge status-badge--canceled">결제취소 · ' + esc(app.paymentMethodLabel || '토스페이') + '</span>';
    }
    if (app.paymentStatus === 'postpaid') {
      return '<span class="status-badge status-badge--postpaid">현장/후불 결제</span>';
    }
    return '';
  }
  function formatPhoneDisplay(raw) {
    var digits = String(raw || '').replace(/[^0-9]/g, '');
    if (digits.length === 11) return digits.slice(0, 3) + '-' + digits.slice(3, 7) + '-' + digits.slice(7);
    if (digits.length === 10) return digits.slice(0, 3) + '-' + digits.slice(3, 6) + '-' + digits.slice(6);
    return String(raw || '').trim();
  }

  /* ============================================================
     일러스트 (매니저 아바타)
  ============================================================ */
  var avSeq = 0;
  function avatarSVG(m, sizeClass) {
    var a = m.avatar;
    var uid = 'avclip' + (++avSeq);
    var backHair = '';
    if (a.style === 'perm' || a.style === 'permGrey') {
      backHair = '<circle cx="60" cy="47" r="28" fill="' + a.hair + '"/>';
    } else if (a.style === 'bob' || a.style === 'sidebob') {
      backHair = '<path d="M33 58 C31 33 44 22 60 22 C76 22 89 33 87 58 L88 74 C86 80 77 80 75 73 L45 73 C43 80 34 80 32 74 Z" fill="' + a.hair + '" stroke="' + a.hairLine + '" stroke-width="1.4"/>';
    } else if (a.style === 'long') {
      backHair = '<path d="M35 56 C33 32 45 23 60 23 C76 23 87 33 85 57 L91 91 C87 99 77 98 73 89 L47 89 C43 98 33 99 29 91 Z" fill="' + a.hair + '" stroke="' + a.hairLine + '" stroke-width="1.4"/>';
    } else if (a.style === 'pony') {
      backHair = '<path d="M76 42 C94 44 98 67 86 86 C82 92 74 90 75 82 C80 67 78 55 70 50 Z" fill="' + a.hair + '" stroke="' + a.hairLine + '" stroke-width="1.4"/>';
    }

    var frontHair = '';
    if (a.style === 'perm' || a.style === 'permGrey') {
      frontHair = '<g fill="' + a.hair + '" stroke="' + a.hairLine + '" stroke-width="1.3">' +
        '<circle cx="40" cy="47" r="8"/><circle cx="45" cy="35" r="9"/><circle cx="57" cy="30" r="9"/><circle cx="70" cy="33" r="9"/><circle cx="79" cy="44" r="8"/>' +
        '<path d="M40 52 C42 40 50 34 61 34 C72 34 79 41 80 52 C74 45 68 43 60 43 C52 43 46 46 40 52Z" stroke="none"/></g>' +
        '<path d="M48 35c4-4 10-6 17-5" stroke="rgba(255,255,255,.24)" stroke-width="2" stroke-linecap="round" fill="none"/>';
    } else if (a.style === 'bob') {
      frontHair = '<path d="M37 53 C36 35 47 27 61 27 C75 27 84 36 83 53 C79 43 72 39 60 39 C49 39 42 44 37 53 Z" fill="' + a.hair + '" stroke="' + a.hairLine + '" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M42 34c5-5 12-7 19-6" stroke="rgba(255,255,255,.22)" stroke-width="2" stroke-linecap="round" fill="none"/>';
    } else if (a.style === 'sidebob') {
      frontHair = '<path d="M37 55 C35 34 47 26 61 26 C76 26 85 36 84 56 C80 46 74 41 66 40 C57 39 47 43 37 55 Z" fill="' + a.hair + '" stroke="' + a.hairLine + '" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M56 27 C64 32 69 37 71 44" stroke="' + a.hairLine + '" stroke-width="1.1" opacity=".55" fill="none"/>' +
        '<path d="M43 35c5-4 11-6 18-6" stroke="rgba(255,255,255,.2)" stroke-width="2" stroke-linecap="round" fill="none"/>';
    } else if (a.style === 'long') {
      frontHair = '<path d="M37 54 C35 34 47 25 61 25 C76 25 86 36 84 55 C80 44 73 39 63 38 C54 38 45 44 37 54 Z" fill="' + a.hair + '" stroke="' + a.hairLine + '" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M39 49 C34 59 34 70 37 80 M82 49 C87 59 87 70 84 80" stroke="' + a.hair + '" stroke-width="6" stroke-linecap="round" fill="none"/>' +
        '<path d="M45 33c5-4 12-6 20-5" stroke="rgba(255,255,255,.2)" stroke-width="2" stroke-linecap="round" fill="none"/>';
    } else {
      frontHair = '<path d="M37 54 C35 34 48 26 62 26 C76 26 86 36 84 56 C80 46 74 42 66 41 C57 40 48 44 37 54 Z" fill="' + a.hair + '" stroke="' + a.hairLine + '" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M46 35c5-4 11-6 18-5" stroke="rgba(255,255,255,.2)" stroke-width="2" stroke-linecap="round" fill="none"/>';
    }

    var glasses = a.glasses ? '<g fill="none" stroke="#5A4A3C" stroke-width="1.4"><rect x="41.5" y="50.5" width="16" height="10.5" rx="5"/><rect x="62.5" y="50.5" width="16" height="10.5" rx="5"/><path d="M57.5 55.5h5"/></g>' : '';
    var earrings = a.earrings ? '<circle cx="37" cy="62" r="2.2" fill="#D6A94B"/><circle cx="83" cy="62" r="2.2" fill="#D6A94B"/>' : '';

    return '<svg viewBox="0 0 120 120" class="avatar-svg' + (sizeClass ? ' ' + sizeClass : '') + '" role="img" aria-label="' + esc(m.name) + ' 매니저 프로필 일러스트">' +
      '<defs><clipPath id="' + uid + '"><circle cx="60" cy="60" r="60"/></clipPath></defs>' +
      '<g clip-path="url(#' + uid + ')">' +
      '<circle cx="60" cy="60" r="60" fill="' + a.bg + '"/>' +
      '<circle cx="94" cy="18" r="30" fill="rgba(255,255,255,.32)"/>' +
      backHair +
      '<path d="M10 122 C12 98 32 88 60 88 C88 88 108 98 110 122 Z" fill="' + a.outfit + '" stroke="#3E362D" stroke-width="1.3" stroke-opacity=".55"/>' +
      '<path d="M47 88 L60 110 L73 88 Z" fill="' + a.shirt + '"/>' +
      '<path d="M47 88 L60 110 L73 88" fill="none" stroke="#3E362D" stroke-width="1.2" stroke-opacity=".35"/>' +
      '<rect x="77" y="101" width="13" height="8" rx="2" fill="#FFF9EE" stroke="#8C7B66" stroke-width=".9"/>' +
      '<path d="M80 105h7" stroke="#A99B87" stroke-width="1"/>' +
      '<path d="M51 73h18v15c0 5-18 5-18 0V73Z" fill="' + a.skinShade + '"/>' +
      '<circle cx="36.5" cy="56" r="4.6" fill="' + a.skin + '" stroke="#3E362D" stroke-width="1.1"/>' +
      '<circle cx="83.5" cy="56" r="4.6" fill="' + a.skin + '" stroke="#3E362D" stroke-width="1.1"/>' +
      '<ellipse cx="60" cy="56" rx="21.5" ry="24.5" fill="' + a.skin + '" stroke="#3E362D" stroke-width="1.3"/>' +
      frontHair +
      '<path d="M48 49.5c2.5-1.8 5.5-1.8 8 0M64 49.5c2.5-1.8 5.5-1.8 8 0" stroke="#5B4638" stroke-width="1.5" stroke-linecap="round" fill="none"/>' +
      '<circle cx="50.5" cy="55.7" r="1.9" fill="#36271F"/><circle cx="69.5" cy="55.7" r="1.9" fill="#36271F"/>' +
      '<path d="M60 57.5c-1.5 2.5-1.5 4 .2 4.6" stroke="#C38F74" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
      '<path d="M53 64.5c4 4.2 10 4.2 14 0" stroke="#9D4B42" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
      '<circle cx="44.5" cy="62" r="3.2" fill="#EA9C8B" opacity=".35"/><circle cx="75.5" cy="62" r="3.2" fill="#EA9C8B" opacity=".35"/>' +
      glasses + earrings +
      '</g></svg>';
  }
  var CHECK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 12.4 3.6 3.6 7.4-7.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var SHIELD_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.3 4.4 5.4v6.2c0 4.7 3.2 8.4 7.6 10 4.4-1.6 7.6-5.3 7.6-10V5.4L12 2.3Z" fill="#2C664B"/><path d="m8.6 11.8 2.3 2.3 4.5-4.7" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var BOLT_SVG = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#F2D58F"/><path d="M22.5 7.5 12.5 21.5h6l-1.5 11 10.5-14.5h-6.3l1.3-10.5Z" fill="#2A4D3A"/></svg>';

  function starGlyph(extra) { return '<svg class="glyph rating-star' + (extra ? ' ' + extra : '') + '" aria-hidden="true"><use href="#glyph-star"></use></svg>'; }

  /* ============================================================
     상태
  ============================================================ */
  var region = DEFAULT_REGION;
  var activeTab = 'home';
  var filters = { tomorrowAm: false, hospital: false, meal: false, care30: false, verified: false };
  var query = '';
  var sortIndex = 0;
  var SORT_OPTIONS = [
    { id: 'recommended', label: '추천순' },
    { id: 'rating', label: '별점순' },
    { id: 'price', label: '가격순' }
  ];
  var reportIdx = 0;
  var replyEditing = false;
  var kakaoView = 'done';
  var kakaoPreviewOpen = false;
  var sheetStack = [];
  var sheetSeq = 0;
  var lastFocusedBeforeSheet = null;
  var TABS = ['home', 'managers', 'report', 'apps'];

  function normalizeRegion(v) {
    for (var i = 0; i < REGIONS.length; i++) if (REGIONS[i].name === v) return v;
    return null;
  }

  /* ============================================================
     토스트
  ============================================================ */
  var toastTimer = null;
  function toast(msg) {
    var root = document.getElementById('toastRoot');
    if (!root) return;
    var old = root.querySelector('.toast');
    if (old) old.remove();
    var t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = '<svg class="glyph" aria-hidden="true"><use href="#glyph-check-circle"></use></svg><span>' + esc(msg) + '</span>';
    root.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('is-show'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove('is-show');
      setTimeout(function () { if (t.parentNode) t.remove(); }, 250);
    }, 2500);
  }

  /* ============================================================
     바텀 시트 시스템
  ============================================================ */
  function openSheet(renderer) {
    lastFocusedBeforeSheet = document.activeElement;
    var sid = ++sheetSeq;
    var overlay = document.createElement('div');
    overlay.className = 'sheet-overlay';
    overlay.style.zIndex = String(1000 + sheetStack.length * 2);
    overlay.innerHTML =
      '<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle-' + sid + '" tabindex="-1">' +
        '<div class="sheet-grab" aria-hidden="true"></div>' +
        '<div class="sheet-head">' +
          '<h2 class="sheet-title" id="sheetTitle-' + sid + '"></h2>' +
          '<button type="button" class="icon-btn sheet-close" aria-label="닫기"><svg class="glyph" aria-hidden="true"><use href="#glyph-x"></use></svg></button>' +
        '</div>' +
        '<div class="sheet-body"></div>' +
        '<div class="sheet-foot" hidden></div>' +
      '</div>';
    document.getElementById('sheetRoot').appendChild(overlay);
    var sheetEl = overlay.querySelector('.sheet');
    var titleEl = overlay.querySelector('.sheet-title');
    var bodyEl = overlay.querySelector('.sheet-body');
    var footEl = overlay.querySelector('.sheet-foot');

    var api = {
      overlay: overlay,
      sheetEl: sheetEl,
      bodyEl: bodyEl,
      footEl: footEl,
      update: function (o) {
        o = o || {};
        if (o.title != null) titleEl.textContent = o.title;
        if (o.body != null) {
          var prev = bodyEl.scrollTop;
          bodyEl.innerHTML = o.body;
          bodyEl.scrollTop = o.resetScroll ? 0 : prev;
        }
        if (o.footer !== undefined) {
          if (o.footer) { footEl.innerHTML = o.footer; footEl.hidden = false; }
          else { footEl.innerHTML = ''; footEl.hidden = true; }
        }
      },
      close: function () { closeSheet(api); }
    };

    overlay.querySelector('.sheet-close').addEventListener('click', function () { api.close(); });
    overlay.addEventListener('click', function (e) { if (e.target === overlay) api.close(); });

    sheetStack.push(api);
    document.body.classList.add('sheet-open');
    requestAnimationFrame(function () {
      overlay.classList.add('is-open');
      sheetEl.focus({ preventScroll: true });
    });
    renderer(api);
    return api;
  }

  function closeSheet(api) {
    var idx = sheetStack.indexOf(api);
    if (idx === -1) return;
    sheetStack.splice(idx, 1);
    api.overlay.classList.remove('is-open');
    setTimeout(function () {
      if (api.overlay.parentNode) api.overlay.remove();
      if (sheetStack.length === 0) {
        document.body.classList.remove('sheet-open');
        if (lastFocusedBeforeSheet && document.contains(lastFocusedBeforeSheet) && lastFocusedBeforeSheet.focus) {
          try { lastFocusedBeforeSheet.focus({ preventScroll: true }); } catch (e) {}
        }
      }
    }, 250);
  }

  document.addEventListener('keydown', function (e) {
    var pvEl = document.getElementById('photoViewer');
    if (pvEl && !pvEl.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closePhotoViewer(); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepPhotoViewer(-1); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepPhotoViewer(1); return; }
    }
    if (e.key === 'Escape' && sheetStack.length) {
      e.preventDefault();
      sheetStack[sheetStack.length - 1].close();
      return;
    }
    if (e.key === 'Tab' && sheetStack.length) {
      var top = sheetStack[sheetStack.length - 1].sheetEl;
      var foc = Array.prototype.slice.call(top.querySelectorAll('button:not([disabled]), [href], input, textarea, select, [tabindex]:not([tabindex="-1"])'))
        .filter(function (el) { return el.offsetParent !== null; });
      if (!foc.length) return;
      var first = foc[0], last = foc[foc.length - 1];
      if (e.shiftKey && (document.activeElement === first || !top.contains(document.activeElement))) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !top.contains(document.activeElement))) {
        e.preventDefault(); first.focus();
      }
    }
  });

  /* ============================================================
     지역
  ============================================================ */
  function renderRegion() {
    var els = document.querySelectorAll('.js-region');
    for (var i = 0; i < els.length; i++) els[i].textContent = region;
  }

  function openRegionSheet() {
    var sheet = openSheet(function (api) {
      api.update({
        title: '지역 선택',
        body: '<p class="sheet-intro">선택한 지역의 천안 돌봄 매니저와 빠른 배정을 찾아드려요.</p><div class="region-list">' +
          REGIONS.map(function (r) {
            var on = r.name === region;
            return '<button type="button" class="region-option' + (on ? ' is-selected' : '') + '" data-region="' + esc(r.name) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
              '<span class="region-info"><span class="region-name">' + esc(r.name) + '</span><span class="region-desc">' + esc(r.desc) + '</span></span>' +
              '<span class="region-check"><svg class="glyph" aria-hidden="true"><use href="#glyph-check"></use></svg></span>' +
            '</button>';
          }).join('') + '</div>',
        footer: ''
      });
      api.overlay.addEventListener('click', function (e) {
        var btn = e.target.closest('[data-region]');
        if (!btn) return;
        var name = btn.dataset.region;
        if (!normalizeRegion(name)) return;
        region = name;
        lsSet('dahome_region', region);
        renderRegion();
        renderManagers();
        sheet.close();
        toast(region + ' 기준으로 바꿨어요');
      });
    });
    return sheet;
  }

  /* ============================================================
     홈: 후기 렌더
  ============================================================ */
  function renderReviews() {
    var wrap = document.getElementById('reviewList');
    if (!wrap) return;
    wrap.innerHTML = REVIEWS.map(function (r) {
      return '<article class="review-card">' +
        '<div class="review-top"><span class="review-stars">' + starGlyph() + ' ' + r.rating.toFixed(1) + '</span><span class="review-tag">' + esc(r.tag) + '</span></div>' +
        '<p class="review-quote">“' + esc(r.quote) + '”</p>' +
        '<div class="review-meta"><span>' + esc(r.author) + '</span><span>' + esc(r.when) + '</span></div>' +
      '</article>';
    }).join('');
  }

  /* ============================================================
     탭 전환
  ============================================================ */
  function switchTab(tab, opts) {
    opts = opts || {};
    if (TABS.indexOf(tab) === -1) tab = 'home';
    activeTab = tab;
    var panels = document.querySelectorAll('.tab-panel');
    for (var i = 0; i < panels.length; i++) {
      var on = panels[i].dataset.panel === tab;
      panels[i].hidden = !on;
      panels[i].classList.toggle('is-active', on);
    }
    var btns = document.querySelectorAll('.tab-btn');
    for (var j = 0; j < btns.length; j++) {
      var active = btns[j].dataset.tabTarget === tab;
      btns[j].classList.toggle('is-active', active);
      if (active) btns[j].setAttribute('aria-current', 'page');
      else btns[j].removeAttribute('aria-current');
    }
    ssSet('dahome_tab', tab);
    if (tab === 'managers') renderManagers();
    if (tab === 'report') renderReport();
    if (tab === 'apps') renderApps();
    if (!opts.silent) {
      try { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
    }
    requestAnimationFrame(function () {
      var els = document.querySelectorAll('#tab-' + tab + ' .reveal:not(.in-view)');
      for (var k = 0; k < els.length; k++) {
        var r = els[k].getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) els[k].classList.add('in-view');
      }
    });
  }

  /* ============================================================
     매니저 찾기
  ============================================================ */
  function getFilteredManagers() {
    var list = MANAGERS.filter(function (m) {
      if (filters.tomorrowAm && m.slots.indexOf('tomorrowAm') === -1) return false;
      if (filters.hospital && m.services.indexOf('hospital') === -1) return false;
      if (filters.meal && m.services.indexOf('meal') === -1) return false;
      if (filters.care30 && m.services.indexOf('care30') === -1) return false;
      if (filters.verified && !m.verified) return false;
      if (query && query.trim()) {
        var q = query.trim().toLowerCase();
        var hay = [m.name, m.role, m.tagline, m.area].concat(m.hospitals).join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    var sortId = SORT_OPTIONS[sortIndex].id;
    var original = MANAGERS.map(function (m) { return m.id; });
    list.sort(function (a, b) {
      if (sortId === 'rating') return (b.rating - a.rating) || (b.reviews - a.reviews);
      if (sortId === 'price') return (a.hourly - b.hourly) || (b.rating - a.rating);
      return original.indexOf(a.id) - original.indexOf(b.id);
    });
    return list;
  }

  function renderManagers() {
    var listEl = document.getElementById('mgrList');
    var emptyEl = document.getElementById('mgrEmpty');
    var countEl = document.getElementById('mgrCount');
    var sortLabel = document.getElementById('sortLabel');
    if (!listEl) return;
    sortLabel.textContent = SORT_OPTIONS[sortIndex].label;

    var list = getFilteredManagers();
    var activeCount = 0;
    Object.keys(filters).forEach(function (k) { if (filters[k]) activeCount++; });
    if (query && query.trim()) activeCount++;

    if (countEl) {
      if (activeCount > 0) countEl.innerHTML = '조건에 맞는 매니저 <strong>' + list.length + '명</strong> <span>(전체 ' + MANAGERS.length + '명)</span>';
      else countEl.innerHTML = esc(region) + ' 돌봄 매니저 <strong>' + list.length + '명</strong>';
    }

    var chips = document.querySelectorAll('.filter-chip');
    for (var c = 0; c < chips.length; c++) {
      var key = chips[c].dataset.filter;
      chips[c].setAttribute('aria-pressed', filters[key] ? 'true' : 'false');
    }

    if (!list.length) {
      listEl.innerHTML = '';
      emptyEl.hidden = false;
      return;
    }
    emptyEl.hidden = true;

    listEl.innerHTML = list.map(function (m, i) {
      return '<article class="manager-card" style="animation-delay:' + Math.min(i * 45, 220) + 'ms">' +
        '<div class="manager-card__top">' +
          '<div class="avatar-wrap">' + avatarSVG(m) + '<span class="verify-badge" title="10단계 신원·건강 인증">' + CHECK_SVG + '</span></div>' +
          '<div class="manager-info">' +
            '<div class="manager-name-row"><h3 class="manager-name">' + esc(m.name) + '<small>' + m.age + '세</small></h3>' +
              '<span class="manager-rating">' + starGlyph() + ' ' + m.rating.toFixed(1) + ' <span>(후기 ' + m.reviews + ')</span></span>' +
            '</div>' +
            '<div class="tag-row"><span class="tag tag--soft">' + esc(m.role) + '</span><span class="tag tag--line">신원·건강 인증</span></div>' +
          '</div>' +
        '</div>' +
        '<div class="manager-tagline"><svg class="glyph gf-15" aria-hidden="true"><use href="#glyph-map-pin"></use></svg><span>' + esc(m.tagline) + '</span></div>' +
        '<div class="manager-foot"><span class="manager-price">시간당 ' + wonShort(m.hourly) + '원~<small>· ' + esc(m.area) + '</small></span></div>' +
        '<button type="button" class="manager-cta" data-manager="' + m.id + '">프로필 · 일정 보기 <svg class="glyph gf-16" aria-hidden="true"><use href="#glyph-chevron-right"></use></svg></button>' +
      '</article>';
    }).join('');
  }

  function resetManagerFilters(silent) {
    filters = { tomorrowAm: false, hospital: false, meal: false, care30: false, verified: false };
    query = '';
    sortIndex = 0;
    var input = document.getElementById('mgrSearch');
    if (input) input.value = '';
    var clearBtn = document.getElementById('mgrSearchClear');
    if (clearBtn) clearBtn.hidden = true;
    renderManagers();
    if (!silent) toast('필터를 초기화했어요');
  }

  function goManagersWithFilter(key, message) {
    resetManagerFilters(true);
    if (key) filters[key] = true;
    switchTab('managers');
    renderManagers();
    if (message) toast(message);
  }

  function handleQuick(kind) {
    if (kind === 'hospital') goManagersWithFilter('hospital', '병원 동행이 가능한 매니저를 보여드려요');
    else if (kind === 'meal') goManagersWithFilter('meal', '식사·복약 돌봄이 가능한 매니저를 보여드려요');
    else if (kind === 'care30') goManagersWithFilter('care30', '퇴원 후 30일 케어 매니저를 보여드려요');
    else if (kind === 'report') switchTab('report');
  }

  /* ============================================================
     매니저 상세 · 신청 시트
  ============================================================ */
  function successCheckSvg() {
    return '<svg class="success-check" viewBox="0 0 66 66" aria-hidden="true">' +
      '<circle cx="33" cy="33" r="31" fill="#E3EFE6"/>' +
      '<circle cx="33" cy="33" r="22" fill="#1E4A37"/>' +
      '<path d="m23.5 33.5 6.5 6.5L43 26.5" fill="none" stroke="#FBFAF5" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';
  }

  function openManagerSheet(managerId, preset) {
    var m = getManager(managerId);
    if (!m) return;
    preset = preset || {};
    var state = {
      slot: (preset.slot && m.slots.indexOf(preset.slot) !== -1) ? preset.slot : m.slots[0],
      service: (preset.service && SERVICES[preset.service]) ? preset.service : 'hospital',
      note: '',
      step: 'form', payMethod: 'tosspay', paying: false
    };
    var sheet = openSheet(function (api) {
      function render(opts) {
        opts = opts || {};
        var svc = SERVICES[state.service];
        var total = m.hourly * svc.hours;
        var slotBtns = SLOT_DEFS.map(function (s) {
          var avail = m.slots.indexOf(s.id) !== -1;
          var sel = state.slot === s.id;
          var d = addDays(TODAY, s.dayOffset);
          return '<button type="button" class="slot-btn' + (sel ? ' is-selected' : '') + '" data-slot="' + s.id + '"' +
            (avail ? '' : ' disabled') + ' aria-pressed="' + (sel ? 'true' : 'false') + '">' +
            '<span class="slot-main">' + s.label + '</span><span class="slot-sub">' + dateLabel(d) + '</span></button>';
        }).join('');
        var serviceBtns = SERVICE_ORDER.map(function (id) {
          var s = SERVICES[id];
          var sel = state.service === id;
          var p = m.hourly * s.hours;
          return '<button type="button" class="service-option' + (sel ? ' is-selected' : '') + '" data-service="' + id + '" role="radio" aria-checked="' + (sel ? 'true' : 'false') + '">' +
            '<span class="service-radio"><svg class="glyph" aria-hidden="true"><use href="#glyph-check"></use></svg></span>' +
            '<span class="service-info"><span class="service-name">' + esc(s.label) + '</span><span class="service-desc">' + esc(s.desc) + '</span></span>' +
            '<span class="service-price">' + won(p) + '</span></button>';
        }).join('');
        var reviewsHtml = m.reviewList.map(function (r) {
          return '<div class="review-mini"><div class="review-mini__head">' + starGlyph() + ' ' + r.rating.toFixed(1) + ' <span>· ' + esc(r.who) + '</span></div><p class="review-mini__text">“' + esc(r.text) + '”</p></div>';
        }).join('');

        api.update({
          title: '프로필 · 일정',
          resetScroll: !!opts.reset,
          body:
            '<div class="manager-sheet-head">' +
              '<div class="avatar-wrap avatar-wrap--lg">' + avatarSVG(m, 'lg') + '<span class="verify-badge">' + CHECK_SVG + '</span></div>' +
              '<div class="manager-info">' +
                '<div class="sheet-name">' + esc(m.name) + '<small>' + m.age + '세</small></div>' +
                '<div class="manager-rating">' + starGlyph() + ' ' + m.rating.toFixed(1) + ' <span>(후기 ' + m.reviews + ')</span></div>' +
                '<div class="tag-row"><span class="tag tag--soft">' + esc(m.role) + '</span><span class="tag tag--line">10단계 인증</span></div>' +
              '</div>' +
            '</div>' +
            '<div class="sheet-meta-grid">' +
              '<div class="meta-cell"><span class="meta-val">' + m.career + '년</span><span class="meta-label">돌봄 경력</span></div>' +
              '<div class="meta-cell"><span class="meta-val">' + m.responseRate + '%</span><span class="meta-label">응답률</span></div>' +
              '<div class="meta-cell"><span class="meta-val">' + wonShort(m.hourly) + '원</span><span class="meta-label">시간당 요금</span></div>' +
            '</div>' +
            '<p class="sheet-bio">' + esc(m.intro) + '</p>' +
            '<div class="manager-tagline" style="margin-top:10px"><svg class="glyph gf-15" aria-hidden="true"><use href="#glyph-map-pin"></use></svg><span>' + esc(m.hospitals.join(' · ')) + ' 외래 동행 · 활동 지역 ' + esc(m.area) + '</span></div>' +
            '<div class="verify-strip"><span class="verify-ic">' + SHIELD_SVG + '</span><div class="verify-strip__text"><strong>10단계 신원·건강 인증 완료</strong><span>배상책임보험 가입 · 범죄·학대 이력 조회 완료</span></div></div>' +
            '<div class="sheet-label"><svg class="glyph" aria-hidden="true"><use href="#glyph-star"></use></svg> 이용 가족 후기 <small>' + m.reviews + '개</small></div>' +
            '<div class="review-mini-list">' + reviewsHtml + '</div>' +
            '<div class="sheet-label"><svg class="glyph" aria-hidden="true"><use href="#glyph-calendar"></use></svg> 날짜 · 시간대</div>' +
            '<div class="slot-grid">' + slotBtns + '</div>' +
            '<div class="sheet-label"><svg class="glyph" aria-hidden="true"><use href="#glyph-list"></use></svg> 서비스 선택</div>' +
            '<div class="service-list" role="radiogroup" aria-label="서비스 선택">' + serviceBtns + '</div>' +
            '<textarea class="text-area sheet-note-field" id="bookingNote" rows="2" placeholder="요청 메모 (선택) · 병원명·이동 방법·주의사항" maxlength="200">' + esc(state.note) + '</textarea>' +
            handoverNoticeHtml() +
            '<div class="price-callout"><div class="price-callout__label"><span>예상 비용</span><small>시간당 ' + wonShort(m.hourly) + '원 × ' + svc.hours + '시간</small></div><strong class="price-big" id="directPrice">' + won(total) + '</strong></div>' +
            '<button type="button" class="random-switch" data-switch-random><span>⚡ 빠른 랜덤 배정으로 바꾸면 <strong>15% 할인</strong></span><svg class="glyph gf-16" aria-hidden="true"><use href="#glyph-arrow-right"></use></svg></button>' +
            '<p class="sheet-disclaimer">결제는 돌봄이 끝난 뒤에 하고, 방문 12시간 전까지는 무료로 취소할 수 있어요.</p>',
          footer:
            '<button type="button" class="btn-primary btn-full" data-book><span>' + won(total) + ' · 돌봄 신청하기</span><svg class="glyph gf-18 cta-arrow" aria-hidden="true"><use href="#glyph-arrow-right"></use></svg></button>' +
            '<p class="foot-note">신청하면 매니저가 일정을 확인한 뒤 알림으로 알려드려요</p>'
        });
      }

      function currentOrder() {
        var svc = SERVICES[state.service];
        var slotDef = getSlot(state.slot);
        var d = addDays(TODAY, slotDef.dayOffset);
        var total = m.hourly * svc.hours;
        return {
          kind: 'direct', managerId: m.id, managerName: m.name,
          managerLabel: m.name + ' 매니저',
          serviceId: svc.id, serviceName: svc.label, hours: svc.hours, hourly: m.hourly,
          slotId: slotDef.id, slotShort: slotDef.short,
          dateISO: isoDate(d), dateLabel: dateLabel(d),
          scheduleText: dateLabel(d) + ' ' + slotDef.timeText,
          basePrice: total, discount: 0, final: total,
          region: region, note: (state.note || '').trim()
        };
      }

      function renderPay(opts) {
        opts = opts || {};
        var order = currentOrder();
        var view = payStepHtml(order, state.payMethod);
        api.update({ title: view.title, resetScroll: !!opts.reset, body: view.body, footer: view.footer });
      }

      function startPay() {
        var slotDef = getSlot(state.slot);
        if (!slotDef || m.slots.indexOf(state.slot) === -1) { toast('가능한 시간대를 골라주세요'); return; }
        state.step = 'pay';
        renderPay({ reset: true });
      }

      function payNow() {
        if (state.paying) return;
        state.paying = true;
        state.step = 'processing';
        var order = currentOrder();
        var pm = getPayMethod(state.payMethod);
        api.update({
          title: pm.id === 'postpaid' ? '접수 중' : '결제 중',
          resetScroll: true,
          body: processingHtml(pm, order),
          footer: ''
        });
        var sheetRef = api;
        setTimeout(function () {
          var paidAt = new Date().toISOString();
          var app = {
            id: newId(), kind: 'direct', managerId: m.id, managerName: m.name,
            serviceId: order.serviceId, serviceName: order.serviceName, hours: order.hours, hourly: order.hourly,
            slotId: order.slotId, slotShort: order.slotShort,
            dateISO: order.dateISO, dateLabel: order.dateLabel,
            scheduleText: order.scheduleText,
            basePrice: order.basePrice, price: order.final, discountRate: 0, saved: 0,
            region: order.region, note: order.note, status: '접수 완료',
            paymentMethod: pm.id, paymentMethodLabel: pm.shortLabel,
            paymentStatus: pm.id === 'postpaid' ? 'postpaid' : 'paid',
            approvalNo: pm.id === 'postpaid' ? '' : genApprovalNo(),
            paidAt: pm.id === 'postpaid' ? '' : paidAt,
            createdAt: paidAt
          };
          saveAppRecord(app);
          renderApps();
          renderBadges();
          toast(pm.id === 'postpaid' ? '현장/후불 결제로 접수했어요' : pm.shortLabel + '로 결제했어요');
          state.paying = false;
          if (sheetStack.indexOf(sheetRef) !== -1) {
            state.step = 'receipt';
            sheetRef.update({
              title: pm.id === 'postpaid' ? '접수 완료' : '결제 완료',
              resetScroll: true,
              body: receiptHtml(app),
              footer: '<div class="foot-actions"><button type="button" class="btn-soft" data-close-sheet>닫기</button><button type="button" class="btn-primary" data-go-apps>내 신청 보기</button></div>'
            });
          }
        }, 600);
      }

      render({ reset: true });

      api.overlay.addEventListener('click', function (e) {
        var slotBtn = e.target.closest('[data-slot]');
        if (slotBtn) {
          if (slotBtn.disabled) return;
          state.slot = slotBtn.dataset.slot;
          render();
          return;
        }
        var svcBtn = e.target.closest('[data-service]');
        if (svcBtn) {
          state.service = svcBtn.dataset.service;
          render();
          return;
        }
        var rnd = e.target.closest('[data-switch-random]');
        if (rnd) {
          var preset2 = { service: state.service, slot: state.slot };
          sheet.close();
          openRandomSheet(preset2);
          return;
        }
        if (e.target.closest('[data-book]')) { startPay(); return; }
        if (e.target.closest('[data-pay-back]')) { state.step = 'form'; state.paying = false; render({ reset: true }); return; }
        var payOpt = e.target.closest('[data-pay-method]');
        if (payOpt) { state.payMethod = payOpt.dataset.payMethod; renderPay({ reset: false }); return; }
        if (e.target.closest('[data-pay-submit]')) { payNow(); return; }
        if (e.target.closest('[data-go-apps]')) { sheet.close(); switchTab('apps'); return; }
        if (e.target.closest('[data-close-sheet]')) { sheet.close(); return; }
      });
      api.overlay.addEventListener('input', function (e) {
        if (e.target && e.target.id === 'bookingNote') state.note = e.target.value;
      });
    });
    return sheet;
  }

  /* ============================================================
     빠른 랜덤 배정 시트
  ============================================================ */
  function randomPrice(svcId) {
    var svc = RANDOM_SERVICES[svcId];
    var base = svc.baseUnit * svc.hours;
    var saved = Math.round(base * 0.15);
    return { base: base, saved: saved, final: base - saved };
  }

  function openRandomSheet(preset) {
    preset = preset || {};
    var state = {
      service: (preset.service && RANDOM_SERVICES[preset.service]) ? preset.service : 'hospital',
      slot: (preset.slot && getSlot(preset.slot)) ? preset.slot : 'tomorrowAm',
      step: 'form', payMethod: 'tosspay', paying: false
    };
    var sheet = openSheet(function (api) {
      function render(opts) {
        opts = opts || {};
        var svc = RANDOM_SERVICES[state.service];
        var pr = randomPrice(state.service);
        var serviceBtns = RANDOM_SERVICE_ORDER.map(function (id) {
          var s = RANDOM_SERVICES[id];
          var sel = state.service === id;
          var p = randomPrice(id);
          return '<button type="button" class="service-option' + (sel ? ' is-selected' : '') + '" data-rservice="' + id + '" role="radio" aria-checked="' + (sel ? 'true' : 'false') + '">' +
            '<span class="service-radio"><svg class="glyph" aria-hidden="true"><use href="#glyph-check"></use></svg></span>' +
            '<span class="service-info"><span class="service-name">' + esc(s.label) + '</span><span class="service-desc">' + esc(s.desc) + '</span></span>' +
            '<span class="service-price">' + won(p.base) + '</span></button>';
        }).join('');
        var slotBtns = SLOT_DEFS.map(function (s) {
          var sel = state.slot === s.id;
          var d = addDays(TODAY, s.dayOffset);
          return '<button type="button" class="slot-btn' + (sel ? ' is-selected' : '') + '" data-rslot="' + s.id + '" aria-pressed="' + (sel ? 'true' : 'false') + '">' +
            '<span class="slot-main">' + s.short + '</span><span class="slot-sub">' + dateLabel(d) + '</span></button>';
        }).join('');

        api.update({
          title: '빠른 랜덤 배정',
          resetScroll: !!opts.reset,
          body:
            '<div class="intro-box">' +
              '<span class="intro-ic">' + BOLT_SVG + '</span>' +
              '<div><p class="intro-title">10단계 인증 매니저를 가장 빠르게 배정해 드려요</p>' +
              '<p class="intro-desc">10단계 신원·건강 인증을 마친 매니저 중 일정이 맞는 분을 바로 배정해 드려요. 직접 고르지 않아도 <strong>15% 할인</strong>이 자동으로 붙어요.</p></div>' +
            '</div>' +
            '<div class="sheet-label"><svg class="glyph" aria-hidden="true"><use href="#glyph-list"></use></svg> 서비스 선택</div>' +
            '<div class="service-list" role="radiogroup" aria-label="서비스 선택">' + serviceBtns + '</div>' +
            '<div class="sheet-label"><svg class="glyph" aria-hidden="true"><use href="#glyph-calendar"></use></svg> 희망 날짜 · 시간대</div>' +
            '<div class="slot-grid">' + slotBtns + '</div>' +
            handoverNoticeHtml() +
            '<div class="price-compare">' +
              '<div class="pc-row"><span class="pc-label">정가</span><span class="pc-base">' + won(pr.base) + '</span></div>' +
              '<div class="pc-row"><span class="pc-label">랜덤 배정 15% 할인가 <span class="pc-discount-chip">-15%</span></span><strong class="pc-final" id="randFinal">' + won(pr.final) + '</strong></div>' +
              '<span class="pc-save">정가 ' + won(pr.base) + ' → ' + won(pr.final) + ' · ' + won(pr.saved) + ' 절약</span>' +
              '<div class="pc-region"><svg class="glyph" aria-hidden="true"><use href="#glyph-map-pin"></use></svg> 배정 지역 · ' + esc(region) + '</div>' +
            '</div>' +
            '<p class="sheet-disclaimer">10단계 신원·건강 인증을 마친 매니저 중 고른 일정에 가능한 분을 배정해 드려요. 매니저는 신청을 마치면 바로 확인할 수 있고, 방문 12시간 전까지는 무료로 취소할 수 있어요.</p>',
          footer:
            '<button type="button" class="btn-primary btn-full" data-rand-submit><span>15% 할인 적용 · ' + won(pr.final) + '으로 신청</span><svg class="glyph gf-18 cta-arrow" aria-hidden="true"><use href="#glyph-arrow-right"></use></svg></button>' +
            '<p class="foot-note"><svg class="glyph gf-13" aria-hidden="true"><use href="#glyph-clock"></use></svg> 지금 신청하면 내일 오전 9시 전에 배정돼요</p>'
        });
      }

      function currentOrder() {
        var svc = RANDOM_SERVICES[state.service];
        var pr = randomPrice(state.service);
        var slot = getSlot(state.slot);
        var d = addDays(TODAY, slot.dayOffset);
        return {
          kind: 'random', managerLabel: '빠른 랜덤 배정',
          serviceId: svc.id, serviceName: svc.label, hours: svc.hours, hourly: svc.baseUnit,
          slotId: slot.id, slotShort: slot.short,
          dateISO: isoDate(d), dateLabel: dateLabel(d),
          scheduleText: dateLabel(d) + ' ' + slot.period,
          basePrice: pr.base, discount: pr.saved, final: pr.final,
          region: region, note: ''
        };
      }

      function renderPay(opts) {
        opts = opts || {};
        var order = currentOrder();
        var view = payStepHtml(order, state.payMethod);
        api.update({ title: view.title, resetScroll: !!opts.reset, body: view.body, footer: view.footer });
      }

      function startPay() {
        state.step = 'pay';
        renderPay({ reset: true });
      }

      function payNow() {
        if (state.paying) return;
        state.paying = true;
        state.step = 'processing';
        var order = currentOrder();
        var pm = getPayMethod(state.payMethod);
        api.update({
          title: pm.id === 'postpaid' ? '접수 중' : '결제 중',
          resetScroll: true,
          body: processingHtml(pm, order),
          footer: ''
        });
        var sheetRef = api;
        setTimeout(function () {
          var svc = RANDOM_SERVICES[state.service];
          var pool = MANAGERS.filter(function (mm) {
            return mm.verified && mm.services.indexOf(svc.id) !== -1 && mm.slots.indexOf(state.slot) !== -1;
          });
          if (!pool.length) pool = MANAGERS.filter(function (mm) { return mm.verified && mm.services.indexOf(svc.id) !== -1; });
          if (!pool.length) pool = MANAGERS.slice();
          var assigned = pool[Math.floor(Math.random() * pool.length)];
          var nowIso = new Date().toISOString();
          var app = {
            id: newId(), kind: 'random', managerId: assigned.id, managerName: assigned.name,
            serviceId: order.serviceId, serviceName: order.serviceName, hours: order.hours, hourly: order.hourly,
            slotId: order.slotId, slotShort: order.slotShort,
            dateISO: order.dateISO, dateLabel: order.dateLabel,
            scheduleText: order.scheduleText,
            basePrice: order.basePrice, price: order.final, discountRate: 15, saved: order.discount,
            region: order.region, note: '', status: '배정 완료',
            paymentMethod: pm.id, paymentMethodLabel: pm.shortLabel,
            paymentStatus: pm.id === 'postpaid' ? 'postpaid' : 'paid',
            approvalNo: pm.id === 'postpaid' ? '' : genApprovalNo(),
            paidAt: pm.id === 'postpaid' ? '' : nowIso,
            createdAt: nowIso
          };
          saveAppRecord(app);
          renderApps();
          renderBadges();
          toast(pm.id === 'postpaid' ? '현장/후불 결제로 접수했어요' : pm.shortLabel + '로 결제했어요');
          state.paying = false;
          if (sheetStack.indexOf(sheetRef) !== -1) {
            state.step = 'receipt';
            sheetRef.update({
              title: pm.id === 'postpaid' ? '접수 완료' : '결제 완료',
              resetScroll: true,
              body: receiptHtml(app),
              footer: '<div class="foot-actions"><button type="button" class="btn-soft" data-close-sheet>닫기</button><button type="button" class="btn-primary" data-go-apps>내 신청 보기</button></div>'
            });
          }
        }, 600);
      }

      render({ reset: true });

      api.overlay.addEventListener('click', function (e) {
        var svcBtn = e.target.closest('[data-rservice]');
        if (svcBtn) { state.service = svcBtn.dataset.rservice; render(); return; }
        var slotBtn = e.target.closest('[data-rslot]');
        if (slotBtn) { state.slot = slotBtn.dataset.rslot; render(); return; }
        if (e.target.closest('[data-rand-submit]')) { startPay(); return; }
        if (e.target.closest('[data-pay-back]')) { state.step = 'form'; state.paying = false; render({ reset: true }); return; }
        var payOpt = e.target.closest('[data-pay-method]');
        if (payOpt) { state.payMethod = payOpt.dataset.payMethod; renderPay({ reset: false }); return; }
        if (e.target.closest('[data-pay-submit]')) { payNow(); return; }
        if (e.target.closest('[data-go-apps]')) { sheet.close(); switchTab('apps'); return; }
        if (e.target.closest('[data-close-sheet]')) { sheet.close(); return; }
      });
    });
    return sheet;
  }

  /* ============================================================
     10단계 인증 · 이용 안내 · 알림 시트
  ============================================================ */
  function openTrustSheet() {
    var steps = TRUST_STEPS.map(function (s, i) {
      return '<div class="verify-step"><span class="verify-num">' + (i + 1) + '</span><div class="verify-body">' +
        '<p class="verify-title">' + esc(s.title) + '<svg class="glyph" aria-hidden="true"><use href="#glyph-check-circle"></use></svg></p>' +
        '<p class="verify-desc">' + esc(s.desc) + '</p></div></div>';
    }).join('');
    openSheet(function (api) {
      api.update({
        title: '10단계 신원·건강 인증',
        body: '<p class="sheet-intro">다홈은 매니저를 10단계로 꼼꼼하게 검증합니다. 모든 단계를 통과한 분만 일하고, 인증 뒤에도 6개월마다 다시 확인해요.</p>' +
          '<div class="verify-list">' + steps + '</div>' +
          '<div class="insurance-card"><strong>배상책임보험 가입</strong><p>돌봄 중 생길 수 있는 사고에 대비해 모든 매니저가 배상책임보험에 가입해 있어요. 보장 범위는 돌봄을 시작하기 전에 안내해 드려요.</p></div>',
        footer: '<button type="button" class="btn-primary btn-full" data-close-sheet>확인했어요</button>'
      });
      api.overlay.addEventListener('click', function (e) {
        if (e.target.closest('[data-close-sheet]')) api.close();
      });
    });
  }

  function openNoticeSheet() {
    openSheet(function (api) {
      api.update({
        title: '이용 안내',
        body: '<div class="notice-list">' + NOTICE_ITEMS.map(function (n) {
          return '<div class="notice-item"><strong><svg class="glyph" aria-hidden="true"><use href="#glyph-' + n.icon + '"></use></svg>' + esc(n.title) + '</strong><p>' + esc(n.text) + '</p></div>';
        }).join('') + '</div>',
        footer: '<button type="button" class="btn-primary btn-full" data-close-sheet>확인</button>'
      });
      api.overlay.addEventListener('click', function (e) {
        if (e.target.closest('[data-close-sheet]')) api.close();
      });
    });
  }

  function openNotificationsSheet() {
    var apps = getApplications();
    var items = '';
    if (apps.length) {
      items += '<div class="notice-item"><strong><svg class="glyph" aria-hidden="true"><use href="#glyph-check-circle"></use></svg>신청한 돌봄 내역이 있어요</strong>' +
        '<p>지금까지 돌봄을 <strong>' + apps.length + '건</strong> 신청했어요. 일정과 금액은 내 신청에서 볼 수 있어요.</p>' +
        '<button type="button" class="notice-action" data-notif-act="apps">내 신청 보기 <svg class="glyph gf-14" aria-hidden="true"><use href="#glyph-arrow-right"></use></svg></button></div>';
    } else {
      items += '<div class="notice-item"><strong><svg class="glyph" aria-hidden="true"><use href="#glyph-clock"></use></svg>내일 오전 가능한 매니저</strong>' +
        '<p>내일 오전 9시에 <strong>4명</strong>의 인증 매니저가 시간이 비어 있어요.</p>' +
        '<button type="button" class="notice-action" data-notif-act="tomorrow">내일 오전 매니저 보기 <svg class="glyph gf-14" aria-hidden="true"><use href="#glyph-arrow-right"></use></svg></button></div>';
    }
    items += '<div class="notice-item"><strong><svg class="glyph" aria-hidden="true"><use href="#glyph-trending-up"></use></svg>⚡ 빠른 랜덤 배정 15% 할인</strong>' +
      '<p>매니저를 직접 고르지 않아도 일정에 맞는 인증 매니저를 바로 배정해 드려요. 지금 신청하면 15% 할인이 자동으로 붙어요.</p>' +
      '<button type="button" class="notice-action" data-notif-act="random">15% 할인으로 신청하기 <svg class="glyph gf-14" aria-hidden="true"><use href="#glyph-arrow-right"></use></svg></button></div>';
    items += '<div class="notice-item"><strong><svg class="glyph" aria-hidden="true"><use href="#glyph-check-circle"></use></svg>10단계 신원·건강 인증</strong>' +
      '<p>모든 매니저는 10단계 인증을 마치고 배상책임보험에 가입했어요.</p>' +
      '<button type="button" class="notice-action" data-notif-act="trust">인증 기준 보기 <svg class="glyph gf-14" aria-hidden="true"><use href="#glyph-arrow-right"></use></svg></button></div>';

    openSheet(function (api) {
      api.update({
        title: '알림',
        body: '<div class="notice-list">' + items + '</div>',
        footer: '<button type="button" class="btn-soft btn-full" data-close-sheet>닫기</button>'
      });
      api.overlay.addEventListener('click', function (e) {
        var act = e.target.closest('[data-notif-act]');
        if (act) {
          var k = act.dataset.notifAct;
          api.close();
          if (k === 'apps') switchTab('apps');
          else if (k === 'tomorrow') { resetManagerFilters(true); filters.tomorrowAm = true; switchTab('managers'); renderManagers(); toast('내일 오전에 가능한 매니저를 보여드려요'); }
          else if (k === 'random') openRandomSheet();
          else if (k === 'trust') openTrustSheet();
          return;
        }
        if (e.target.closest('[data-close-sheet]')) api.close();
      });
    });
  }

  /* ============================================================
     안심 리포트
  ============================================================ */
  var CARE_PHOTOS = {
    meal: { src: 'care-meal.png', alt: '점심상 앞에 앉아 환하게 웃고 계신 어머니', label: '점심 식사', place: '집 · 점심상' },
    hospital: { src: 'care-hospital.png', alt: '병원 외래 대기 의자에서 케어매니저와 진료 안내지를 함께 보고 있는 어르신', label: '외래 동행', place: '단국대병원 외래 대기실' },
    meds: { src: 'care-meds.png', alt: '거실 테이블에서 케어매니저가 건넨 약봉투와 물컵을 들고 웃고 계신 어머니', label: '약 챙기기', place: '집 · 거실' }
  };
  var EXPAND_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v5M15 4h5v5M20 15v5h-5M4 15v5h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function buildReports() {
    var templates = [
      {
        status: '차분한 하루였어요',
        headline: '어머니가 오늘 하루 편안하게 보내셨어요.',
        metrics: [
          { icon: 'utensils', val: '2/3', label: '식사' },
          { icon: 'check-circle', val: '3/3', label: '복약' },
          { icon: 'moon', val: '7시간', label: '수면' },
          { icon: 'droplet', val: '6잔', label: '수분' }
        ],
        managerId: 'kim', noteAt: '오늘 18:10 · 김순자 매니저', kakaoPhotos: ['hospital', 'meal'],
        managerNote: '어머니 오늘 점심 잘 드시고, 오후엔 소파에서 편히 쉬셨어요. 저녁 약은 제가 나가기 전에 물과 함께 준비해 뒀고요. 내일 아침에 혈압 한 번 더 재서 알려드릴게요.',
        quickReplies: ['네, 감사합니다!', '저녁 약도 꼭 챙겨주세요', '내일 오전에 제가 들를게요'],
        items: [
          { id: 'breakfast', time: '08:20', icon: 'utensils', title: '아침 식사', text: '부드러운 야채죽과 계란찜을 <strong>다 드셨어요</strong>.', memory: { cat: 'meal', text: '아침엔 부드러운 야채죽과 계란찜을 잘 드셔요' } },
          { id: 'med-am', time: '09:00', icon: 'check-circle', title: '아침 복약', text: '혈압약·당뇨약 아침분을 직접 드시는 것까지 확인했어요.' },
          { id: 'hospital', time: '10:30', icon: 'map-pin', title: '외래 동행 메모', photo: 'hospital', photoCaption: '외래 접수 후 대기 중이에요', text: '<strong>단국대병원 정형외과</strong> 정기검진에 동행했어요. 접수·진료·수납을 도왔고, 귀가 후 어머니 표정이 편안해 보이셨어요.', memory: { cat: 'med', text: '단국대병원 정형외과 정기검진 · 접수와 수납은 매니저가 함께해요' } },
          { id: 'lunch', time: '12:40', icon: 'utensils', title: '점심 식사', photo: 'meal', photoCaption: '어머니 점심 식사 챙겨드렸어요', text: '닭가슴살죽과 나물 반찬을 2/3 정도 드셨어요.', memory: { cat: 'meal', text: '닭가슴살죽과 나물 반찬은 2/3 정도 드셔요' } },
          { id: 'walk', time: '14:10', icon: 'sun', title: '생활 돌봄', text: '실내 산책 15분. 난방과 조명을 확인하고 물도 챙겨드렸어요.', memory: { cat: 'walk', text: '실내 산책 15분이 적당하고 난방을 미리 켜 두면 좋아요' } },
          { id: 'med-pm', time: '17:00', icon: 'check-circle', title: '저녁 복약 준비', photo: 'meds', photoCaption: '저녁 약 챙겨드렸어요', text: '저녁 약은 밥 먹은 뒤에 드시도록 식탁에 준비해 뒀어요. 보호자님이 한 번 확인해 주세요.', memory: { cat: 'med', text: '저녁 약은 식후에 드시도록 식탁에 준비해 두면 잊지 않으세요' } }
        ]
      },
      {
        status: '차분히 회복 중이에요',
        headline: '어머니가 어제보다 걸음이 한결 가벼워지셨어요.',
        metrics: [
          { icon: 'utensils', val: '3/3', label: '식사' },
          { icon: 'check-circle', val: '3/3', label: '복약' },
          { icon: 'moon', val: '7시간', label: '수면' },
          { icon: 'droplet', val: '7잔', label: '수분' }
        ],
        managerId: 'park', noteAt: '어제 18:05 · 박미영 매니저', kakaoPhotos: ['meal', 'meds'],
        managerNote: '어제는 오전에 장을 봐서 저녁까지 먹을 죽과 반찬을 준비해 두었어요. 오후 재활 보행 연습도 10분 정도 무리 없이 마치셨어요.',
        quickReplies: ['수고 많으셨어요', '오늘 저녁은 뭔가요?', '내일 일정 확인 부탁드려요'],
        items: [
          { id: 'breakfast', time: '08:30', icon: 'utensils', title: '아침 식사', text: '전날 준비한 야채죽을 따뜻하게 데워 <strong>다 드셨어요</strong>.', memory: { cat: 'meal', text: '전날 준비한 야채죽은 아침에 따뜻하게 데워 드려요' } },
          { id: 'med-am', time: '09:10', icon: 'check-circle', title: '아침 복약', text: '혈압약 아침분 복용 후 30분간 앉아 계시도록 살폈어요.' },
          { id: 'grocery', time: '10:40', icon: 'shopping-bag', title: '식사 준비 · 장보기', text: '가까운 마트에서 야채와 두부를 사 와 점심과 저녁 반찬을 준비했어요.', memory: { cat: 'talk', text: '함께 장 볼 때 좋아하시는 두부와 애호박 이야기로 대화가 잘 통해요' } },
          { id: 'lunch', time: '12:30', icon: 'utensils', title: '점심 식사', photo: 'meal', photoCaption: '어머니 점심 식사 챙겨드렸어요', text: '두부조림과 애호박볶음, 밥 반 공기를 드셨어요.' },
          { id: 'rehab', time: '15:00', icon: 'sun', title: '재활 보행 연습', text: '복도 왕복 10분을 부축하며 연습했어요. 무리 없이 잘 마치셨어요.', memory: { cat: 'walk', text: '복도 왕복 10분 재활 보행은 부축하면 무리 없이 걸으세요' } },
          { id: 'med-pm', time: '17:20', icon: 'check-circle', title: '저녁 복약', photo: 'meds', photoCaption: '저녁 약 챙겨드렸어요', text: '저녁 약 복용까지 확인하고 귀가했어요.', memory: { cat: 'med', text: '저녁 약까지 확인하고 귀가하면 그날 복약이 모두 끝나요' } }
        ]
      },
      {
        status: '퇴원 첫날, 잘 지내셨어요',
        headline: '퇴원 후 첫날, 집에서 편히 쉬며 보내셨어요.',
        metrics: [
          { icon: 'utensils', val: '2/3', label: '식사' },
          { icon: 'check-circle', val: '3/3', label: '복약' },
          { icon: 'moon', val: '8시간', label: '수면' },
          { icon: 'droplet', val: '5잔', label: '수분' }
        ],
        managerId: 'kim', noteAt: '이틀 전 17:40 · 김순자 매니저', kakaoPhotos: ['meds', 'meal'],
        managerNote: '퇴원 약을 종류별로 나눠 약통에 정리해 뒀어요. 상처 부위는 깨끗하고 붉어짐 없이 잘 유지되고 있어요. 다음 외래는 처방대로 이틀 뒤에 동행할 예정이에요.',
        quickReplies: ['약통 정리 감사합니다', '상처 부위는 괜찮은가요?', '외래 당일 준비물 알려주세요'],
        items: [
          { id: 'med-sort', time: '09:10', icon: 'check-circle', title: '퇴원 약 정리', photo: 'meds', photoCaption: '퇴원 약 정리해 드렸어요', text: '처방받은 5종 약을 아침·점심·저녁 칸으로 나눠 <strong>약통에 정리</strong>했어요.', memory: { cat: 'med', text: '처방약 5종은 아침·점심·저녁 약통 칸으로 나눠 정리해 드려요' } },
          { id: 'breakfast', time: '09:40', icon: 'utensils', title: '아침 식사', text: '흰죽과 부드러운 달걀찜을 준비해 드렸어요. 절반 정도 드셨어요.' },
          { id: 'med-am', time: '10:00', icon: 'check-circle', title: '아침 복약', text: '식후 약 복용을 확인하고 물을 한 컵 챙겨드렸어요.' },
          { id: 'dressing', time: '11:30', icon: 'heart', title: '상처 부위 확인 메모', text: '수술 부위 상처는 깨끗하게 잘 아물고 있어요. 붉어짐이나 부기는 없었어요.', memory: { cat: 'med', text: '수술 부위는 붉어짐이나 부기 없이 깨끗하게 아물고 있어요' } },
          { id: 'lunch', time: '12:40', icon: 'utensils', title: '점심 식사', photo: 'meal', photoCaption: '어머니 점심 식사 챙겨드렸어요', text: '두부와 애호박을 넣은 부드러운 밥을 2/3 정도 드셨어요.', memory: { cat: 'meal', text: '두부와 애호박을 넣은 부드러운 밥을 2/3 정도 드셔요' } },
          { id: 'med-pm', time: '16:30', icon: 'check-circle', title: '저녁 복약 준비', text: '저녁 약을 약통에서 꺼내 식탁에 준비해 뒀어요.' }
        ]
      }
    ];
    return templates.map(function (t, idx) {
      var d = addDays(TODAY, -idx);
      t.idx = idx;
      t.offset = -idx;
      t.date = d;
      t.dateKey = isoDate(d);
      return t;
    });
  }
  var REPORTS = buildReports();

  /* ============================================================
     카카오톡 알림톡 미리보기 · 수신 설정
  ============================================================ */
  var KAKAO_META = [
    { service: '외래 동행', startTime: '오전 9:40', doneTime: '오후 6:10', reportTime: '오후 6:15', special: '단국대병원 외래 동행 완료 · 귀가 후 편안하게 쉬셨어요' },
    { service: '식사·생활 돌봄', startTime: '오전 9:50', doneTime: '오후 5:30', reportTime: '오후 5:35', special: '복도 왕복 10분 재활 보행을 무리 없이 마쳤어요' },
    { service: '퇴원 첫날 돌봄', startTime: '오전 9:10', doneTime: '오후 5:00', reportTime: '오후 5:05', special: '수술 부위 상처가 깨끗하게 잘 아물고 있어요' }
  ];
  function kakaoSummaryHtml(rows) {
    return rows.map(function (r) {
      return '<div class="kk-summary-row"><span class="kk-label">' + esc(r[0]) + '</span><span class="kk-val">' + esc(r[1]) + '</span></div>';
    }).join('');
  }
  function kakaoPhotosOn() { return lsGet('dahome_kakao_alert_photo') !== '0'; }
  function kakaoPhotoKeys(rep) {
    var keys = (rep && rep.kakaoPhotos && rep.kakaoPhotos.length) ? rep.kakaoPhotos : ['hospital', 'meal'];
    return keys.filter(function (k) { return !!CARE_PHOTOS[k]; }).slice(0, 2);
  }
  function kakaoPhotoBlockHtml(rep) {
    var keys = kakaoPhotoKeys(rep);
    if (!keys.length) return '';
    return '<button type="button" class="kk-photo kk-photo--' + keys.length + '" data-kakao-photo="' + esc(keys[0]) + '" aria-label="돌봄 현장 사진 크게 보기">' +
      '<span class="kk-photo-grid">' + keys.map(function (k) {
        var p = CARE_PHOTOS[k];
        return '<img src="' + p.src + '" alt="' + esc(p.alt) + '">';
      }).join('') + '</span>' +
      '<span class="kk-photo-count">' + EXPAND_ICON + '사진 ' + keys.length + '장</span>' +
    '</button>';
  }
  function kakaoPreviewHtml() {
    var rep = REPORTS[reportIdx] || REPORTS[0];
    var mgr = getManager(rep.managerId) || MANAGERS[0];
    var meta = KAKAO_META[reportIdx] || KAKAO_META[0];
    var meal = rep.metrics[0] ? rep.metrics[0].val : '2/3';
    var med = rep.metrics[1] ? rep.metrics[1].val : '3/3';
    var title, body, stamp, rows;
    if (kakaoView === 'start') {
      title = mgr.name + ' 매니저님이 ' + meta.service + '을 시작했어요';
      body = '오늘 ' + meta.startTime + ', 어머니 곁에서 돌봄을 시작했어요.<br>이상이 있으면 바로 알려드릴게요.';
      stamp = meta.startTime;
      rows = kakaoSummaryHtml([
        ['방문 시작', meta.startTime],
        ['돌봄 내용', meta.service],
        ['담당 매니저', mgr.name + ' 매니저']
      ]);
    } else if (kakaoView === 'report') {
      title = '오늘의 안심 리포트가 도착했어요';
      body = mgr.name + ' 매니저님의 ' + meta.service + ' 돌봄 일지가 도착했어요.<br>오늘 하루 어머니가 어떻게 지내셨는지 확인해 보세요.';
      stamp = meta.reportTime;
      rows = kakaoSummaryHtml([
        ['식사', '점심 ' + meal + ' 섭취'],
        ['복약', med + ' 확인'],
        ['특이사항', meta.special]
      ]);
    } else {
      title = mgr.name + ' 매니저님이 ' + meta.service + '을 마쳤어요';
      body = '오늘 어머니 곁에서 돌봄을 잘 마쳤어요.<br>아래 내용을 확인해 보세요.';
      stamp = meta.doneTime;
      rows = kakaoSummaryHtml([
        ['식사', '점심 ' + meal + ' 섭취'],
        ['복약', med + ' 확인'],
        ['특이사항', meta.special]
      ]);
    }
    var y = rep.date.getFullYear();
    var dateText = y + '년 ' + (rep.date.getMonth() + 1) + '월 ' + rep.date.getDate() + '일 ' + DAY_NAMES[rep.date.getDay()] + '요일';
    var showPhotos = kakaoView !== 'start' && kakaoPhotosOn();
    var photoHtml = showPhotos ? kakaoPhotoBlockHtml(rep) : '';
    var detailBtn = kakaoView === 'start'
      ? '<button type="button" class="kk-btn" data-kakao-detail>안심 리포트 자세히 보기</button>'
      : (kakaoView === 'done'
        ? '<button type="button" class="kk-btn" data-kakao-photos>사진·리포트 전체 보기</button>'
        : '<button type="button" class="kk-btn" data-kakao-report>사진·리포트 전체 보기</button>');
    return '<div class="kakao-window">' +
      '<div class="kakao-window__bar">' +
        '<span class="kk-back" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M14.5 6 8.5 12l6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        '<span class="kk-bar-title">[다홈 알림톡]</span>' +
        '<span class="kk-bar-dots" aria-hidden="true">⋯</span>' +
      '</div>' +
      '<div class="kakao-window__chat">' +
        '<div class="kk-date">' + esc(dateText) + '</div>' +
        '<div class="kk-msg-row">' +
          '<span class="kk-avatar" aria-hidden="true"><svg viewBox="0 0 40 40"><path d="M20 7 7 17.5c-.8.6-.3 1.9.7 1.9h2.8v9.8c0 1.4 1.1 2.5 2.5 2.5h13.6c1.4 0 2.5-1.1 2.5-2.5v-9.8h2.8c1 0 1.5-1.3.7-1.9L20 7Z" fill="#3C1E1E"/><path d="M20 25.5s-4.8-2.9-4.8-6.2c0-1.6 1.3-2.9 2.8-2.9.8 0 1.6.4 2 1 .4-.6 1.2-1 2-1 1.5 0 2.8 1.3 2.8 2.9 0 3.3-4.8 6.2-4.8 6.2Z" fill="#FEE500"/></svg></span>' +
          '<div class="kk-msg">' +
            '<span class="kk-sender">다홈</span>' +
            '<div class="kk-bubble' + (photoHtml ? ' has-photo' : '') + '">' +
              photoHtml +
              '<strong class="kk-msg-title">' + esc(title) + '</strong>' +
              '<p class="kk-msg-body">' + body + '</p>' +
              '<div class="kk-summary">' + rows + '</div>' +
              detailBtn +
            '</div>' +
            '<span class="kk-stamp">' + esc(stamp) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }
  function renderKakaoPreview() {
    var win = document.getElementById('kakaoWindow');
    if (win) win.innerHTML = kakaoPreviewHtml();
    var tabs = document.querySelectorAll('[data-kakao-view]');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].dataset.kakaoView === kakaoView;
      tabs[i].classList.toggle('is-active', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
  }
  function setToggle(btn, on) {
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-checked', on ? 'true' : 'false');
  }
  function shortStamp(stamp) {
    var parts = String(stamp || '').split(' ');
    return parts.length > 1 ? parts[parts.length - 1] : stamp;
  }
  function markKakaoSettingsSaved() {
    var at = nowStamp();
    lsSet('dahome_kakao_settings_at', at);
    var saved = document.getElementById('kakaoSettingsSaved');
    if (saved) { saved.hidden = false; saved.textContent = '저장됨 · ' + shortStamp(at); }
  }
  function syncKakaoSettings() {
    var phone = document.getElementById('kakaoPhone');
    if (phone) phone.value = lsGet('dahome_kakao_phone') || '';
    var toggles = document.querySelectorAll('[data-kakao-alert]');
    for (var i = 0; i < toggles.length; i++) {
      var key = 'dahome_kakao_alert_' + toggles[i].dataset.kakaoAlert;
      var v = lsGet(key);
      setToggle(toggles[i], v === null ? true : v === '1');
    }
    var saved = document.getElementById('kakaoSettingsSaved');
    var at = lsGet('dahome_kakao_settings_at');
    if (saved) {
      if (at) { saved.hidden = false; saved.textContent = '저장됨 · ' + shortStamp(at); }
      else saved.hidden = true;
    }
  }
  function bindKakaoEvents() {
    var preview = document.getElementById('kakaoPreview');
    var toggleBtn = document.getElementById('kakaoPreviewToggle');
    var toggleLabel = document.getElementById('kakaoPreviewToggleLabel');
    if (toggleBtn && preview) {
      toggleBtn.addEventListener('click', function () {
        kakaoPreviewOpen = !kakaoPreviewOpen;
        preview.hidden = !kakaoPreviewOpen;
        toggleBtn.setAttribute('aria-expanded', kakaoPreviewOpen ? 'true' : 'false');
        if (toggleLabel) toggleLabel.textContent = kakaoPreviewOpen ? '미리보기 접기' : '카톡 알림톡 미리보기';
        if (kakaoPreviewOpen) {
          renderKakaoPreview();
          try { preview.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' }); } catch (e) {}
        }
      });
    }
    var sendBtn = document.getElementById('kakaoSendTest');
    if (sendBtn) {
      sendBtn.addEventListener('click', function () {
        var phoneEl = document.getElementById('kakaoPhone');
        var raw = phoneEl ? phoneEl.value.trim() : (lsGet('dahome_kakao_phone') || '');
        var display = formatPhoneDisplay(raw) || '010-XXXX-XXXX';
        var msg = display + '로 예시 알림톡을 보냈어요 (시연용)';
        var status = document.getElementById('kakaoSendStatus');
        if (status) status.textContent = '방금 ' + msg;
        toast(msg);
      });
    }
    var phone = document.getElementById('kakaoPhone');
    if (phone) {
      phone.addEventListener('input', function () {
        lsSet('dahome_kakao_phone', phone.value.trim());
        markKakaoSettingsSaved();
      });
    }
    var toggles = document.querySelectorAll('[data-kakao-alert]');
    for (var i = 0; i < toggles.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var on = !btn.classList.contains('is-on');
          setToggle(btn, on);
          lsSet('dahome_kakao_alert_' + btn.dataset.kakaoAlert, on ? '1' : '0');
          markKakaoSettingsSaved();
          renderKakaoPreview();
        });
      })(toggles[i]);
    }
  }

  function reportCheckKey(rep, itemId) { return 'dahome_report_check_' + rep.dateKey + '_' + itemId; }
  function reportReplyKey(rep) { return 'dahome_report_reply_' + rep.dateKey; }
  function reportPhotoKey(rep) { return 'dahome_report_photo_' + rep.dateKey; }

  function readGuardianPhoto(rep) {
    var raw = lsGetJSON(reportPhotoKey(rep));
    return raw && raw.src ? raw : null;
  }

  function getReportPhotos(rep) {
    var list = [];
    var seen = {};
    (rep.items || []).forEach(function (it) {
      if (!it.photo || seen[it.photo]) return;
      var p = CARE_PHOTOS[it.photo];
      if (!p) return;
      seen[it.photo] = true;
      list.push({
        key: it.photo, src: p.src, alt: p.alt,
        badge: '매니저가 올린 현장 사진',
        caption: it.photoCaption || it.title,
        meta: it.time + ' · ' + p.place
      });
    });
    var g = readGuardianPhoto(rep);
    if (g) {
      list.push({
        key: 'guardian', src: g.src, alt: '보호자가 추가한 사진',
        badge: '보호자가 추가한 사진',
        caption: '보호자가 추가한 사진',
        meta: (g.at ? g.at + ' · ' : '') + '보호자 추가'
      });
    }
    return list;
  }

  function renderReportPhotos() {
    var rep = REPORTS[reportIdx];
    var grid = document.getElementById('photoGrid');
    var count = document.getElementById('photoCount');
    if (!grid || !rep) return;
    var photos = getReportPhotos(rep);
    if (count) count.textContent = '현장 사진 ' + photos.length + '장';
    var html = '';
    var seen = {};
    (rep.items || []).forEach(function (it) {
      if (!it.photo || seen[it.photo]) return;
      var p = CARE_PHOTOS[it.photo];
      if (!p) return;
      seen[it.photo] = true;
      html += '<div class="photo-item">' +
        '<button type="button" class="photo-thumb" data-report-photo="' + esc(it.photo) + '" aria-label="' + esc(it.title) + ' 현장 사진 크게 보기">' +
          '<img src="' + p.src + '" alt="' + esc(p.alt) + '">' +
          '<span class="photo-badge">매니저</span>' +
          '<span class="photo-thumb__cap">' + esc(it.time) + ' · ' + esc(p.label) + '</span>' +
        '</button>' +
      '</div>';
    });
    var g = readGuardianPhoto(rep);
    if (g) {
      html += '<div class="photo-item photo-item--guardian">' +
        '<button type="button" class="photo-thumb" data-report-photo="guardian" aria-label="보호자가 추가한 사진 크게 보기">' +
          '<img src="' + esc(g.src) + '" alt="보호자가 추가한 사진">' +
          '<span class="photo-badge photo-badge--guardian">보호자</span>' +
          '<span class="photo-thumb__cap">' + esc(g.at ? g.at + ' 추가' : '보호자 추가') + '</span>' +
        '</button>' +
        '<button type="button" class="photo-remove" data-photo-remove aria-label="보호자가 추가한 사진 빼기"><span>' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>' +
        '</span></button>' +
      '</div>';
    } else {
      html += '<label class="photo-add" for="guardianPhotoInput">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' +
        '<span>보호자가 찍은<br>사진 한 장 더하기</span>' +
      '</label>';
    }
    grid.innerHTML = html;
  }

  function handleGuardianPhotoPick(file) {
    if (!file) return;
    if (file.type && !/^image\//.test(file.type)) { toast('사진 파일만 고를 수 있어요'); return; }
    var rep = REPORTS[reportIdx];
    if (!rep) return;
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var src = reader.result;
        try {
          var maxSide = 1000;
          var iw = img.width || 1, ih = img.height || 1;
          var scale = Math.min(1, maxSide / Math.max(iw, ih));
          var w = Math.max(1, Math.round(iw * scale));
          var h = Math.max(1, Math.round(ih * scale));
          var canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          src = canvas.toDataURL('image/jpeg', 0.72);
        } catch (e) {}
        saveGuardianPhoto(rep, src);
      };
      img.onerror = function () { toast('사진을 불러오지 못했어요'); };
      img.src = reader.result;
    };
    reader.onerror = function () { toast('사진을 불러오지 못했어요'); };
    reader.readAsDataURL(file);
  }

  function saveGuardianPhoto(rep, dataUrl) {
    try {
      localStorage.setItem(reportPhotoKey(rep), JSON.stringify({ src: dataUrl, at: nowStamp() }));
      toast('보호자 사진을 리포트에 남겼어요');
      renderReportPhotos();
      renderKakaoPreview();
    } catch (e) {
      toast('사진 용량이 커서 저장하지 못했어요');
    }
  }

  /* ---------- 현장 사진 뷰어 (인앱 모달) ---------- */
  var pvPhotos = [];
  var pvIndex = 0;
  var pvLastFocus = null;
  var pvClosingTimer = null;

  function renderPhotoViewer() {
    var item = pvPhotos[pvIndex];
    var el = document.getElementById('photoViewer');
    if (!el || !item) return;
    var img = document.getElementById('photoViewerImg');
    var count = document.getElementById('photoViewerCount');
    var badge = document.getElementById('photoViewerBadge');
    var cap = document.getElementById('photoViewerCaption');
    var meta = document.getElementById('photoViewerMeta');
    var prev = document.getElementById('photoViewerPrev');
    var next = document.getElementById('photoViewerNext');
    if (img) { img.src = item.src; img.alt = item.alt || ''; }
    if (count) count.textContent = (pvIndex + 1) + ' / ' + pvPhotos.length;
    if (badge) { badge.textContent = item.badge || '현장 사진'; badge.hidden = !item.badge; }
    if (cap) cap.textContent = item.caption || '';
    if (meta) meta.textContent = item.meta || '';
    var multi = pvPhotos.length > 1;
    if (prev) prev.hidden = !multi;
    if (next) next.hidden = !multi;
  }

  function openPhotoViewer(photos, index) {
    if (!photos || !photos.length) return;
    pvPhotos = photos;
    pvIndex = Math.max(0, Math.min(index || 0, photos.length - 1));
    var el = document.getElementById('photoViewer');
    if (!el) return;
    pvLastFocus = document.activeElement;
    clearTimeout(pvClosingTimer);
    el.hidden = false;
    document.body.classList.add('photo-viewer-open');
    renderPhotoViewer();
    requestAnimationFrame(function () { el.classList.add('is-open'); });
    var closeBtn = document.getElementById('photoViewerClose');
    if (closeBtn) { try { closeBtn.focus({ preventScroll: true }); } catch (e) {} }
  }

  function closePhotoViewer() {
    var el = document.getElementById('photoViewer');
    if (!el || el.hidden) return;
    el.classList.remove('is-open');
    document.body.classList.remove('photo-viewer-open');
    pvClosingTimer = setTimeout(function () { el.hidden = true; }, 180);
    if (pvLastFocus && document.contains(pvLastFocus) && pvLastFocus.focus) {
      try { pvLastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function stepPhotoViewer(dir) {
    if (pvPhotos.length < 2) return;
    pvIndex = (pvIndex + dir + pvPhotos.length) % pvPhotos.length;
    renderPhotoViewer();
  }

  function openReportPhotoViewer(key) {
    var rep = REPORTS[reportIdx];
    if (!rep) return;
    var photos = getReportPhotos(rep);
    if (!photos.length) return;
    var idx = 0;
    for (var i = 0; i < photos.length; i++) if (photos[i].key === key) { idx = i; break; }
    openPhotoViewer(photos, idx);
  }

  function bindPhotoViewer() {
    var el = document.getElementById('photoViewer');
    if (!el) return;
    el.addEventListener('click', function (e) {
      if (e.target.closest('#photoViewerClose')) { closePhotoViewer(); return; }
      if (e.target.closest('#photoViewerPrev')) { stepPhotoViewer(-1); return; }
      if (e.target.closest('#photoViewerNext')) { stepPhotoViewer(1); return; }
      if (e.target === el || e.target.classList.contains('photo-viewer__stage')) closePhotoViewer();
    });
  }

  function renderReportDates() {
    var wrap = document.getElementById('reportDates');
    if (!wrap) return;
    var labels = ['오늘', '어제', '2일 전'];
    wrap.innerHTML = REPORTS.map(function (rep, i) {
      return '<button type="button" class="date-btn' + (i === reportIdx ? ' is-active' : '') + '" role="tab" aria-selected="' + (i === reportIdx ? 'true' : 'false') + '" data-date-idx="' + i + '">' +
        '<span class="date-weekday">' + DAY_NAMES[rep.date.getDay()] + '요일</span>' +
        '<span class="date-day">' + (rep.date.getMonth() + 1) + '월 ' + rep.date.getDate() + '일</span>' +
        '<span class="date-rel">' + labels[i] + '</span></button>';
    }).join('');
  }

  function renderReportSummary() {
    var rep = REPORTS[reportIdx];
    var el = document.getElementById('reportSummary');
    if (!el) return;
    el.innerHTML =
      '<div class="summary-head"><span class="summary-date">' + dateLabel(rep.date) + '</span>' +
        '<span class="summary-status"><svg class="glyph gf-14" aria-hidden="true"><use href="#glyph-check-circle"></use></svg>' + esc(rep.status) + '</span></div>' +
      '<p class="summary-text">' + esc(rep.headline) + '</p>' +
      '<div class="metric-grid">' + rep.metrics.map(function (mt) {
        return '<div class="metric"><span class="metric-ic"><svg class="glyph" aria-hidden="true"><use href="#glyph-' + mt.icon + '"></use></svg></span>' +
          '<span class="metric-val">' + esc(mt.val) + '</span><span class="metric-label">' + esc(mt.label) + '</span></div>';
      }).join('') + '</div>';
  }

  function renderReportTimeline() {
    var rep = REPORTS[reportIdx];
    var ol = document.getElementById('reportTimeline');
    var prog = document.getElementById('checkProgress');
    if (!ol) return;
    var checkedCount = 0;
    ol.innerHTML = rep.items.map(function (it) {
      var checked = lsGet(reportCheckKey(rep, it.id)) === '1';
      if (checked) checkedCount++;
      var photoHtml = '';
      if (it.photo && CARE_PHOTOS[it.photo]) {
        var ph = CARE_PHOTOS[it.photo];
        photoHtml = '<button type="button" class="tl-photo" data-report-photo="' + esc(it.photo) + '" aria-label="' + esc(it.title) + ' 현장 사진 크게 보기">' +
          '<img src="' + ph.src + '" alt="' + esc(ph.alt) + '">' +
          '<span class="tl-photo__cap">' + EXPAND_ICON + '현장 사진 · 크게 보기</span>' +
        '</button>';
      }
      var memHtml = '';
      if (it.memory) {
        var memSaved = findNotebookByText(it.memory.text);
        memHtml = '<div class="tl-mem-row">' +
          '<button type="button" class="memorize-btn' + (memSaved ? ' is-saved' : '') + '" data-memorize="' + esc(it.id) + '" aria-pressed="' + (memSaved ? 'true' : 'false') + '"' + (memSaved ? ' disabled' : '') + '>' +
            '<svg class="glyph gf-13" aria-hidden="true"><use href="#glyph-' + (memSaved ? 'check' : 'heart') + '"></use></svg>' +
            '<span>' + (memSaved ? '기억됨' : '수첩에 기억하기') + '</span></button>' +
        '</div>';
      }
      return '<li class="tl-item' + (checked ? ' is-checked' : '') + '">' +
        '<span class="tl-time">' + it.time + '</span>' +
        '<span class="tl-rail"><span class="tl-dot"><svg class="glyph" aria-hidden="true"><use href="#glyph-' + it.icon + '"></use></svg></span></span>' +
        '<div class="tl-body"><div class="tl-head">' +
          '<div><h3 class="tl-title">' + esc(it.title) + '</h3><p class="tl-text">' + it.text + '</p></div>' +
          '<button type="button" class="checkbtn' + (checked ? ' is-checked' : '') + '" data-check-item="' + it.id + '" role="checkbox" aria-checked="' + (checked ? 'true' : 'false') + '" aria-label="' + esc(it.title) + ' 확인">' +
            '<span class="checkmark"><svg class="glyph" aria-hidden="true"><use href="#glyph-check"></use></svg></span><span>' + (checked ? '확인됨' : '확인') + '</span></button>' +
        '</div>' + memHtml + photoHtml + '</div></li>';
    }).join('');
    if (prog) prog.textContent = '보호자 확인 ' + checkedCount + '/' + rep.items.length;
  }

  function renderReportReply() {
    var rep = REPORTS[reportIdx];
    var mgr = getManager(rep.managerId) || MANAGERS[0];
    var noteEl = document.getElementById('managerNote');
    var savedEl = document.getElementById('replySaved');
    var composer = document.getElementById('replyComposer');
    var statusEl = document.getElementById('replyStatus');
    var quickEl = document.getElementById('quickReplies');
    var input = document.getElementById('replyInput');
    if (!noteEl) return;

    noteEl.innerHTML =
      '<div class="manager-note__head"><div class="avatar-wrap avatar-wrap--sm">' + avatarSVG(mgr, 'sm') + '</div>' + esc(mgr.name) + ' 매니저</div>' +
      '<p class="manager-note__text">' + esc(rep.managerNote) + '</p>' +
      '<span class="manager-note__meta">' + esc(rep.noteAt) + '</span>';

    var saved = lsGetJSON(reportReplyKey(rep));
    if (statusEl) statusEl.textContent = saved ? (replyEditing ? '수정 중' : '답장 보냄') : '답장을 남겨보세요';

    if (saved && !replyEditing) {
      savedEl.hidden = false;
      savedEl.innerHTML =
        '<div class="saved-reply__head"><span>보호자가 남긴 답장</span><button type="button" class="reply-edit" data-edit-reply>수정</button></div>' +
        '<p class="saved-reply__text">' + esc(saved.text) + '</p>' +
        '<div class="saved-reply__meta"><span>' + esc(saved.at) + '</span></div>';
      composer.hidden = true;
    } else {
      savedEl.hidden = true;
      composer.hidden = false;
      quickEl.innerHTML = rep.quickReplies.map(function (q) {
        return '<button type="button" class="quick-reply" data-quick-reply="' + esc(q) + '">' + esc(q) + '</button>';
      }).join('');
      if (replyEditing && saved && input && !input.value) input.value = saved.text;
    }
  }

  function renderReport() {
    if (reportIdx < 0 || reportIdx >= REPORTS.length) reportIdx = 0;
    renderReportDates();
    renderReportSummary();
    renderReportPhotos();
    renderReportTimeline();
    renderReportReply();
    renderKakaoPreview();
  }

  /* ============================================================
     내 신청
  ============================================================ */
  function getApplications() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('dahome_app_') === 0) {
          var raw = localStorage.getItem(k);
          if (!raw) continue;
          try {
            var obj = JSON.parse(raw);
            if (obj && obj.id) { obj._key = k; out.push(obj); }
          } catch (e) {}
        }
      }
    } catch (e) {}
    out.sort(function (a, b) {
      var ca = a.createdAt || '', cb = b.createdAt || '';
      if (ca === cb) return String(b.id).localeCompare(String(a.id));
      return cb.localeCompare(ca);
    });
    return out;
  }

  function renderBadges() {
    var apps = getApplications();
    var badge = document.getElementById('tabBadge');
    var chip = document.getElementById('appsCountChip');
    var dot = document.getElementById('notifDot');
    if (badge) {
      if (apps.length > 0) { badge.hidden = false; badge.textContent = apps.length > 9 ? '9+' : String(apps.length); }
      else { badge.hidden = true; }
    }
    if (chip) chip.textContent = apps.length + '건';
    if (dot) dot.hidden = apps.length === 0;
  }

  function appCardHtml(app, idx) {
    var m = getManager(app.managerId);
    var av = m ? avatarSVG(m, 'sm') : '<div class="avatar-wrap avatar-wrap--sm"></div>';
    var isRandom = app.kind === 'random';
    var payBadge = paymentBadgeHtml(app);
    var adminSt = app.adminStatus;
    var flowBadge = adminSt
      ? '<span class="status-badge ' + (adminSt === '돌봄 완료' ? 'status-badge--paid' : (adminSt === '매니저 확정' ? 'status-badge--received' : 'status-badge--assigned')) + '">' + esc(adminSt) + '</span>'
      : (isRandom ? '<span class="status-badge status-badge--assigned">배정 완료</span>' : '<span class="status-badge status-badge--received">' + esc(app.status || '접수 완료') + '</span>');
    var badges = payBadge + flowBadge + (isRandom
      ? '<span class="badge-random">⚡ 빠른 랜덤 배정 (15% 할인)</span>'
      : '<span class="tag tag--line">직접 선택</span>');
    var priceHtml = isRandom
      ? '<s>' + won(app.basePrice) + '</s><span class="save-tag">-' + wonShort(app.saved) + '원 절약</span><strong>' + won(app.price) + '</strong>'
      : '<strong>' + won(app.price) + '</strong>';
    var noteHtml = app.note ? '<p class="app-note"><strong>요청 메모</strong> · ' + esc(app.note) + '</p>' : '';
    var payActions = '';
    if (app.paymentStatus === 'paid') {
      payActions = '<div class="app-actions app-actions--pay">' +
        '<button type="button" class="btn-soft" data-app-act="receipt" data-app-id="' + esc(app.id) + '">영수증 다시보기</button>' +
        '<button type="button" class="btn-danger-soft" data-app-act="paycancel" data-app-id="' + esc(app.id) + '">결제취소</button></div>';
    } else if (app.paymentStatus === 'canceled' || app.paymentStatus === 'postpaid') {
      payActions = '<div class="app-actions app-actions--pay">' +
        '<button type="button" class="btn-soft" data-app-act="receipt" data-app-id="' + esc(app.id) + '">' + (app.paymentStatus === 'postpaid' ? '접수 확인' : '영수증 보기') + '</button></div>';
    }
    return '<article class="app-card" style="animation-delay:' + Math.min(idx * 40, 200) + 'ms">' +
      '<div class="app-card__top">' +
        '<div class="avatar-wrap avatar-wrap--sm">' + av + (m ? '<span class="verify-badge">' + CHECK_SVG + '</span>' : '') + '</div>' +
        '<div class="app-card__title"><div class="app-badges">' + badges + '</div>' +
          '<h3 class="app-manager">' + esc(app.managerName) + ' 매니저</h3>' +
          '<p class="app-service">' + esc(app.serviceName || '') + ' · ' + esc(app.region || region) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="app-schedule"><svg class="glyph gf-16" aria-hidden="true"><use href="#glyph-calendar"></use></svg><span>' + esc(app.scheduleText || (app.dateLabel || '') + ' ' + (app.timeText || '')) + '</span></div>' +
      noteHtml +
      '<div class="app-price-row">' + priceHtml + '</div>' +
      payActions +
      '<div class="app-actions"><button type="button" class="btn-soft" data-app-act="detail" data-app-id="' + esc(app.id) + '">신청 상세</button>' +
        '<button type="button" class="btn-danger-soft" data-app-act="cancel" data-app-id="' + esc(app.id) + '">신청 취소</button></div>' +
    '</article>';
  }

  function renderApps() {
    var listEl = document.getElementById('appsList');
    var emptyEl = document.getElementById('appsEmpty');
    if (!listEl) return;
    var apps = getApplications();
    if (!apps.length) {
      listEl.innerHTML = '';
      listEl.hidden = true;
      emptyEl.hidden = false;
    } else {
      emptyEl.hidden = true;
      listEl.hidden = false;
      listEl.innerHTML = apps.map(appCardHtml).join('');
    }
    renderBadges();
    renderNotebook();
  }

  function openAppDetailSheet(appId) {
    var apps = getApplications();
    var app = null;
    for (var i = 0; i < apps.length; i++) if (apps[i].id === appId) app = apps[i];
    if (!app) return;
    var m = getManager(app.managerId);
    var isRandom = app.kind === 'random';
    var noteRow = app.note ? '<div class="summary-row"><dt>요청 메모</dt><dd>' + esc(app.note) + '</dd></div>' : '';
    var payInfo = '';
    if (app.paymentStatus === 'paid') payInfo = '결제완료 · ' + (app.paymentMethodLabel || '토스페이');
    else if (app.paymentStatus === 'canceled') payInfo = '결제취소 · ' + (app.paymentMethodLabel || '토스페이');
    else if (app.paymentStatus === 'postpaid') payInfo = '현장/후불 결제';
    var priceRows = isRandom
      ? '<div class="summary-row"><dt>정가</dt><dd><s>' + won(app.basePrice) + '</s></dd></div>' +
        '<div class="summary-row"><dt>랜덤 배정 15% 할인</dt><dd>-' + won(app.saved) + '</dd></div>' +
        '<div class="summary-row"><dt>최종 금액</dt><dd>' + won(app.price) + '<small>' + (payInfo || (won(app.saved) + ' 절약')) + '</small></dd></div>'
      : '<div class="summary-row"><dt>예상 비용</dt><dd>' + won(app.price) + '<small>' + (payInfo || '돌봄이 끝나면 결제') + '</small></dd></div>';
    var payRow = '';
    if (app.paymentStatus === 'paid' && app.approvalNo) {
      payRow = '<div class="summary-row"><dt>승인번호</dt><dd class="tr-mono">' + esc(app.approvalNo) + '<small>' + esc(fmtDateTime(app.paidAt)) + '</small></dd></div>';
    } else if (app.paymentStatus === 'canceled') {
      payRow = '<div class="summary-row"><dt>결제 취소</dt><dd>' + esc(fmtDateTime(app.paymentCanceledAt)) + '</dd></div>';
    }
    var receiptBtn = app.paymentStatus === 'paid'
      ? '<button type="button" class="btn-soft btn-full" style="margin-top:10px" data-detail-receipt>영수증 다시보기</button>'
      : ((app.paymentStatus === 'canceled' || app.paymentStatus === 'postpaid')
        ? '<button type="button" class="btn-soft btn-full" style="margin-top:10px" data-detail-receipt>' + (app.paymentStatus === 'postpaid' ? '접수 확인' : '영수증 보기') + '</button>'
        : '');
    openSheet(function (api) {
      api.update({
        title: '신청 상세',
        body:
          (m ? '<div class="summary-assigned"><div class="avatar-wrap avatar-wrap--sm">' + avatarSVG(m, 'sm') + '<span class="verify-badge">' + CHECK_SVG + '</span></div>' +
            '<div><strong>' + esc(m.name) + ' 매니저 · ' + esc(m.role) + '</strong><span>' + starGlyph() + ' ' + m.rating.toFixed(1) + ' (후기 ' + m.reviews + ') · ' + esc(m.area) + '</span></div></div>' : '') +
          (isRandom ? '<div style="margin-bottom:9px"><span class="badge-random">⚡ 빠른 랜덤 배정 (15% 할인)</span></div>' : '') +
          '<dl class="summary-card">' +
            '<div class="summary-row"><dt>상태</dt><dd>' + esc(app.adminStatus || app.status || '') + '</dd></div>' +
            '<div class="summary-row"><dt>일정</dt><dd>' + esc(app.scheduleText || '') + '</dd></div>' +
            '<div class="summary-row"><dt>서비스</dt><dd>' + esc(app.serviceName || '') + '</dd></div>' +
            '<div class="summary-row"><dt>지역</dt><dd>' + esc(app.region || '') + '</dd></div>' +
            noteRow + priceRows + payRow +
            '<div class="summary-row"><dt>신청 일시</dt><dd>' + esc(fmtIso(app.createdAt)) + '</dd></div>' +
          '</dl>' + receiptBtn,
        footer: '<div class="foot-actions"><button type="button" class="btn-danger-soft" data-detail-cancel>신청 취소</button><button type="button" class="btn-primary" data-close-sheet>확인</button></div>'
      });
      api.overlay.addEventListener('click', function (e) {
        if (e.target.closest('[data-detail-receipt]')) { api.close(); setTimeout(function () { openReceiptSheet(app.id); }, 60); return; }
        if (e.target.closest('[data-detail-cancel]')) { api.close(); setTimeout(function () { openCancelSheet(app.id); }, 60); return; }
        if (e.target.closest('[data-close-sheet]')) api.close();
      });
    });
  }

  function fmtIso(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return dateLabel(d) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function openCancelSheet(appId) {
    var apps = getApplications();
    var app = null;
    for (var i = 0; i < apps.length; i++) if (apps[i].id === appId) app = apps[i];
    if (!app) return;
    openSheet(function (api) {
      api.update({
        title: '신청 취소',
        body: '<div class="cancel-box"><strong>돌봄 신청을 취소할까요?</strong>' +
          '<p>' + esc(app.managerName) + ' 매니저 · ' + esc(app.scheduleText || '') + '<br>' + esc(app.serviceName || '') + ' · ' + won(app.price) + '</p>' +
          '<p>취소하면 신청 내역에서 지워져요. 같은 일정으로 다시 신청할 수는 있지만, 배정되는 매니저와 15% 할인 혜택은 달라질 수 있어요.</p></div>',
        footer: '<div class="foot-actions"><button type="button" class="btn-soft" data-keep-app>유지하기</button><button type="button" class="btn-primary btn-danger" data-confirm-cancel>신청 취소</button></div>'
      });
      api.overlay.addEventListener('click', function (e) {
        if (e.target.closest('[data-keep-app]')) { api.close(); return; }
        if (e.target.closest('[data-confirm-cancel]')) {
          lsRemove('dahome_app_' + app.id);
          renderApps();
          api.close();
          toast('신청을 취소했어요');
        }
      });
    });
  }

  function openReceiptSheet(appId) {
    var apps = getApplications();
    var app = null;
    for (var i = 0; i < apps.length; i++) if (apps[i].id === appId) app = apps[i];
    if (!app) return;
    var canceled = app.paymentStatus === 'canceled';
    var postpaid = app.paymentStatus === 'postpaid';
    var title = canceled ? '결제취소 영수증' : (postpaid ? '접수 확인' : '결제 영수증');
    var footHtml;
    if (!canceled && !postpaid) {
      footHtml = '<div class="foot-actions"><button type="button" class="btn-danger-soft" data-receipt-cancel>결제취소</button><button type="button" class="btn-primary" data-close-sheet>확인</button></div>';
    } else {
      footHtml = '<button type="button" class="btn-primary btn-full" data-close-sheet>확인</button>';
    }
    openSheet(function (api) {
      api.update({
        title: title,
        resetScroll: true,
        body: receiptHtml(app),
        footer: footHtml
      });
      api.overlay.addEventListener('click', function (e) {
        if (e.target.closest('[data-receipt-cancel]')) { api.close(); setTimeout(function () { openPayCancelSheet(app.id); }, 60); return; }
        if (e.target.closest('[data-close-sheet]')) api.close();
      });
    });
  }

  function openPayCancelSheet(appId) {
    var apps = getApplications();
    var app = null;
    for (var i = 0; i < apps.length; i++) if (apps[i].id === appId) app = apps[i];
    if (!app || app.paymentStatus !== 'paid') return;
    var label = app.paymentMethodLabel || '토스페이';
    openSheet(function (api) {
      api.update({
        title: '결제 취소',
        resetScroll: true,
        body: '<div class="cancel-box"><strong>' + esc(label) + ' 결제를 취소할까요?</strong>' +
          '<p>' + esc(app.managerName) + ' 매니저 · ' + esc(app.scheduleText || '') + '<br>' + esc(app.serviceName || '') + ' · ' + won(app.price) + '</p>' +
          '<p>결제를 취소하면 금액이 환불되고, 신청 내역은 결제취소로 남아요. (시연용)</p></div>',
        footer: '<div class="foot-actions"><button type="button" class="btn-soft" data-keep-pay>유지하기</button><button type="button" class="btn-primary btn-danger" data-confirm-paycancel>결제 취소</button></div>'
      });
      api.overlay.addEventListener('click', function (e) {
        if (e.target.closest('[data-keep-pay]')) { api.close(); return; }
        if (e.target.closest('[data-confirm-paycancel]')) {
          app.paymentStatus = 'canceled';
          app.paymentCanceledAt = new Date().toISOString();
          saveAppRecord(app);
          renderApps();
          api.close();
          toast('결제를 취소했어요');
        }
      });
    });
  }

  /* ============================================================
     호텔식 어르신 케어 수첩 · 관리자 인수인계 메모
  ============================================================ */
  var NB_CATS = [
    { id: 'meal', label: '식사/음료', icon: 'utensils' },
    { id: 'walk', label: '이동/보행', icon: 'arrow-right' },
    { id: 'med', label: '병원/복약', icon: 'check-circle' },
    { id: 'talk', label: '성향/대화', icon: 'heart' }
  ];
  var NB_PREFIX = 'dahome_notebook_';
  var NB_MEMO_PREFIX = 'dahome_adminmemo_';
  var NB_SEED = [
    { id: 'seed1', cat: 'meal', text: '따뜻한 미역국을 잘 드셨어요' },
    { id: 'seed2', cat: 'walk', text: '오른쪽 무릎 보호대 착용 후 외출 선호' },
    { id: 'seed3', cat: 'med', text: '약 복용 전 미온수 한 모금 먼저 드심' },
    { id: 'seed4', cat: 'talk', text: '점심때 보호자님과 통화하시면 환하게 웃으셔요' }
  ];
  var nbAddCat = 'meal';

  function nbCat(id) {
    for (var i = 0; i < NB_CATS.length; i++) if (NB_CATS[i].id === id) return NB_CATS[i];
    return NB_CATS[0];
  }
  function collectByPrefix(prefix) {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(prefix) === 0) {
          var obj = lsGetJSON(k);
          if (obj && obj.id) { obj._key = k; out.push(obj); }
        }
      }
    } catch (e) {}
    return out;
  }
  function getNotebookItems() {
    var out = collectByPrefix(NB_PREFIX);
    out.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
    return out;
  }
  function findNotebookByText(text) {
    var t = String(text || '').trim();
    if (!t) return null;
    var items = getNotebookItems();
    for (var i = 0; i < items.length; i++) {
      if (String(items[i].text || '').trim() === t) return items[i];
    }
    return null;
  }
  function getAdminMemos() {
    var out = collectByPrefix(NB_MEMO_PREFIX);
    out.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    return out;
  }
  function ensureNotebookSeeded() {
    if (lsGet('dahome_notebook_seeded') === '1') return;
    if (!collectByPrefix(NB_PREFIX).length) {
      var base = Date.now() - 100000;
      NB_SEED.forEach(function (s, i) {
        lsSet(NB_PREFIX + s.id, JSON.stringify({ id: s.id, cat: s.cat, text: s.text, src: 'seed', at: '', ts: base + i }));
      });
    }
    lsSet('dahome_notebook_seeded', '1');
  }
  function addNotebookItem(cat, text, src) {
    text = String(text || '').trim();
    if (!text) return null;
    var dup = findNotebookByText(text);
    if (dup) return dup;
    var id = 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var it = { id: id, cat: nbCat(cat).id, text: text, src: src || 'manual', at: nowStamp(), ts: Date.now() };
    lsSet(NB_PREFIX + id, JSON.stringify(it));
    return it;
  }
  function markNotebookSaved() {
    var saved = document.getElementById('memoSaved');
    var at = nowStamp();
    if (saved) { saved.hidden = false; saved.textContent = '저장됨 · ' + at; }
    return at;
  }
  function handoverNoticeHtml() {
    var n = getNotebookItems().length;
    var pinned = lsGet('dahome_handover_pin') === '1';
    return '<div class="handover-note" role="note">' +
      '<span class="handover-note__ic" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24"><path d="M6 4.5h12a1.5 1.5 0 0 1 1.5 1.5v12.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 6 4.5Z" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8.5 2.8h7v3.4h-7z" fill="currentColor" opacity=".3"/><path d="M8.5 10h7M8.5 13.5h7M8.5 17h4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>' +
      '</span>' +
      '<div class="handover-note__text">' +
        '<strong>저장된 어르신 케어 수첩(' + n + '건)이 배정 매니저에게 자동 전달돼요</strong>' +
        '<span>같은 설명을 매번 반복하지 않아도 돼요' + (pinned ? ' · 고정된 중요 인수인계 포함' : '') + '</span>' +
      '</div></div>';
  }
  function renderAdminView() {
    var items = getNotebookItems();
    var apps = getApplications();
    var countEl = document.getElementById('adminVisitCount');
    if (countEl) countEl.textContent = '누적 이용 ' + apps.length + '회' + (apps.length > 0 ? ' · 단골 케어' : '');
    var tagsEl = document.getElementById('adminPrefTags');
    if (tagsEl) {
      var hospital = (lsGet('dahome_care_hospital') || '').trim();
      var tags = ['#' + (hospital ? hospital.replace(/\s+/g, '_') : '단국대병원_정형외과'), '#오전_진료_선호', '#보호자_점심통화'];
      tagsEl.innerHTML = tags.map(function (t) { return '<span class="pref-tag">' + esc(t) + '</span>'; }).join('');
    }
    var sumEl = document.getElementById('adminCatSummary');
    if (sumEl) {
      sumEl.innerHTML = NB_CATS.map(function (c) {
        var n = items.filter(function (it) { return it.cat === c.id; }).length;
        return '<span class="admin-cat-pill"><span class="nb-group-ic"><svg class="glyph" aria-hidden="true"><use href="#glyph-' + c.icon + '"></use></svg></span>' + c.label + ' <strong>' + n + '</strong></span>';
      }).join('');
    }
    var pinned = lsGet('dahome_handover_pin') === '1';
    var pt = document.getElementById('handoverPinToggle');
    if (pt) {
      pt.classList.toggle('is-on', pinned);
      pt.setAttribute('aria-checked', pinned ? 'true' : 'false');
    }
    var banner = document.getElementById('handoverPinBanner');
    if (banner) banner.hidden = !pinned;
    var pinTxt = document.getElementById('handoverPinText');
    if (pinTxt) {
      var memos = getAdminMemos();
      pinTxt.textContent = memos.length
        ? '최신 메모 · ' + memos[0].text
        : '새 매니저 배정 시 이 수첩과 기억 ' + items.length + '건을 가장 먼저 확인해요';
    }
    var listEl = document.getElementById('adminMemoList');
    var emptyEl = document.getElementById('adminMemoEmpty');
    var memos2 = getAdminMemos();
    if (listEl) {
      listEl.innerHTML = memos2.map(function (mm) {
        return '<article class="admin-memo-item" role="listitem">' +
          '<div class="admin-memo-head">' +
            '<span class="admin-memo-author">' + esc(mm.author || '관리자') + '</span>' +
            '<span class="admin-memo-at">' + esc(mm.at || '') + '</span>' +
            '<button type="button" class="admin-memo-del" data-adminmemo-del="' + esc(mm._key) + '" aria-label="인수인계 메모 삭제"><svg class="glyph gf-14" aria-hidden="true"><use href="#glyph-x"></use></svg></button>' +
          '</div>' +
          '<p class="admin-memo-text">' + esc(mm.text) + '</p>' +
        '</article>';
      }).join('');
    }
    if (emptyEl) emptyEl.hidden = memos2.length > 0;
  }
  function renderNotebook() {
    var apps = getApplications();
    var badge = document.getElementById('notebookBadge');
    if (badge) {
      badge.textContent = apps.length > 0 ? '누적 이용 ' + apps.length + '회 · 단골 케어' : '누적 이용 0회 · 첫 돌봄 준비';
      badge.classList.toggle('is-regular', apps.length > 0);
    }
    var items = getNotebookItems();
    var groupsEl = document.getElementById('nbGroups');
    if (groupsEl) {
      groupsEl.innerHTML = NB_CATS.map(function (c) {
        var list = items.filter(function (it) { return it.cat === c.id; });
        return '<div class="nb-group" data-nb-group="' + c.id + '">' +
          '<div class="nb-group-head">' +
            '<span class="nb-group-ic"><svg class="glyph" aria-hidden="true"><use href="#glyph-' + c.icon + '"></use></svg></span>' +
            '<span class="nb-group-name">' + c.label + '</span>' +
            '<span class="nb-group-count">' + list.length + '</span>' +
          '</div>' +
          (list.length
            ? '<div class="nb-chip-list">' + list.map(function (it) {
                return '<span class="nb-chip nb-chip--' + c.id + '">' +
                  '<span class="nb-chip-text">' + esc(it.text) + '</span>' +
                  '<button type="button" class="nb-chip-del" data-nb-del="' + esc(it._key) + '" aria-label="' + esc(it.text) + ' 기억 삭제"><svg class="glyph gf-13" aria-hidden="true"><use href="#glyph-x"></use></svg></button>' +
                '</span>';
              }).join('') + '</div>'
            : '<p class="nb-group-empty">아직 기억한 내용이 없어요</p>') +
        '</div>';
      }).join('');
    }
    var quicks = document.querySelectorAll('[data-nb-quick]');
    for (var i = 0; i < quicks.length; i++) {
      var parts = (quicks[i].dataset.nbQuick || '').split('|');
      var exists = !!findNotebookByText(parts[1] || '');
      quicks[i].classList.toggle('is-added', exists);
      quicks[i].setAttribute('aria-pressed', exists ? 'true' : 'false');
    }
    renderAdminView();
  }
  function setNotebookMode(mode) {
    if (mode !== 'admin') mode = 'notebook';
    ssSet('dahome_nb_mode', mode);
    var tabs = document.querySelectorAll('[data-nb-mode]');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].dataset.nbMode === mode;
      tabs[i].classList.toggle('is-active', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    var nbPanel = document.getElementById('nbPanelNotebook');
    var adPanel = document.getElementById('nbPanelAdmin');
    if (nbPanel) nbPanel.hidden = mode !== 'notebook';
    if (adPanel) adPanel.hidden = mode !== 'admin';
  }
  function addNotebookFromInput() {
    var input = document.getElementById('nbAddInput');
    var text = input ? input.value.trim() : '';
    if (!text) { toast('기억할 내용을 적어주세요'); if (input) input.focus(); return; }
    if (findNotebookByText(text)) { toast('이미 수첩에 기억하고 있어요'); if (input) input.value = ''; return; }
    addNotebookItem(nbAddCat, text, 'manual');
    if (input) input.value = '';
    markNotebookSaved();
    renderNotebook();
    renderReportTimeline();
    toast('케어 수첩에 기억했어요');
  }
  function addAdminMemo() {
    var input = document.getElementById('adminMemoInput');
    var text = input ? input.value.trim() : '';
    if (!text) { toast('전달할 내용을 적어주세요'); if (input) input.focus(); return; }
    var id = 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    lsSet(NB_MEMO_PREFIX + id, JSON.stringify({ id: id, text: text, at: nowStamp(), author: '관리자', ts: Date.now() }));
    if (input) input.value = '';
    markNotebookSaved();
    renderAdminView();
    toast('관리자 인수인계 메모를 저장했어요');
  }
  function bindNotebookEvents() {
    document.addEventListener('click', function (e) {
      var modeTab = e.target.closest('[data-nb-mode]');
      if (modeTab) { setNotebookMode(modeTab.dataset.nbMode); return; }
      var catChip = e.target.closest('[data-nb-cat]');
      if (catChip) {
        nbAddCat = nbCat(catChip.dataset.nbCat).id;
        var cats = document.querySelectorAll('[data-nb-cat]');
        for (var i = 0; i < cats.length; i++) {
          var on = cats[i].dataset.nbCat === nbAddCat;
          cats[i].classList.toggle('is-selected', on);
          cats[i].setAttribute('aria-checked', on ? 'true' : 'false');
        }
        return;
      }
      if (e.target.closest('#nbAddBtn')) { addNotebookFromInput(); return; }
      var quick = e.target.closest('[data-nb-quick]');
      if (quick) {
        var parts = (quick.dataset.nbQuick || '').split('|');
        var qcat = parts[0] || 'talk';
        var qtext = parts[1] || '';
        if (!qtext) return;
        if (findNotebookByText(qtext)) { toast('이미 수첩에 기억하고 있어요'); return; }
        addNotebookItem(qcat, qtext, 'quick');
        markNotebookSaved();
        renderNotebook();
        renderReportTimeline();
        toast('케어 수첩에 기억했어요');
        return;
      }
      var del = e.target.closest('[data-nb-del]');
      if (del) {
        lsRemove(del.dataset.nbDel);
        markNotebookSaved();
        renderNotebook();
        renderReportTimeline();
        toast('수첩에서 지웠어요');
        return;
      }
      var pinToggle = e.target.closest('#handoverPinToggle');
      if (pinToggle) {
        var next = lsGet('dahome_handover_pin') !== '1';
        lsSet('dahome_handover_pin', next ? '1' : '0');
        markNotebookSaved();
        renderAdminView();
        toast(next ? '중요 인수인계를 고정했어요' : '중요 인수인계 고정을 풀었어요');
        return;
      }
      if (e.target.closest('#adminMemoAddBtn')) { addAdminMemo(); return; }
      var mdel = e.target.closest('[data-adminmemo-del]');
      if (mdel) {
        lsRemove(mdel.dataset.adminmemoDel);
        markNotebookSaved();
        renderAdminView();
        toast('인수인계 메모를 삭제했어요');
        return;
      }
    });
    var nbInput = document.getElementById('nbAddInput');
    if (nbInput) {
      nbInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); addNotebookFromInput(); }
      });
    }
  }

  /* ============================================================
     돌봄 메모 (기본 메모)
  ============================================================ */
  function syncMemoFields() {
    var hospital = document.getElementById('memoHospital');
    var notes = document.getElementById('memoNotes');
    var saved = document.getElementById('memoSaved');
    if (hospital) hospital.value = lsGet('dahome_care_hospital') || '';
    if (notes) notes.value = lsGet('dahome_care_notes') || '';
    if (saved) {
      var at = lsGet('dahome_care_memo_at') || lsGet('dahome_notebook_at');
      if (at) { saved.hidden = false; saved.textContent = '저장됨 · ' + at; }
      else saved.hidden = true;
    }
  }

  function saveMemo() {
    var hospital = document.getElementById('memoHospital');
    var notes = document.getElementById('memoNotes');
    var saved = document.getElementById('memoSaved');
    var at = nowStamp();
    lsSet('dahome_care_hospital', (hospital.value || '').trim());
    lsSet('dahome_care_notes', (notes.value || '').trim());
    lsSet('dahome_care_memo_at', at);
    if (saved) { saved.hidden = false; saved.textContent = '저장됨 · ' + at; }
    renderAdminView();
    toast('기본 메모를 저장했어요');
  }

  /* ============================================================
     모션: reveal · count-up · parallax
  ============================================================ */
  function initReveal() {
    var els = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    if (!els.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('in-view'); });
      return;
    }
    els.forEach(function (el, i) {
      el.style.setProperty('--reveal-delay', Math.min(i * 45, 180) + 'ms');
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in-view');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -3% 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  function animateCount(el) {
    if (el.dataset.counted === '1') return;
    el.dataset.counted = '1';
    var target = parseFloat(el.dataset.count);
    var decimals = parseInt(el.dataset.decimals || '0', 10);
    if (isNaN(target)) return;
    if (reduceMotion) {
      el.textContent = decimals ? target.toFixed(decimals) : String(Math.round(target));
      return;
    }
    var dur = 780;
    var t0 = performance.now();
    function tick(t) {
      var p = Math.min(1, (t - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = target * eased;
      el.textContent = decimals ? val.toFixed(decimals) : String(Math.round(val));
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = decimals ? target.toFixed(decimals) : String(Math.round(target));
    }
    requestAnimationFrame(tick);
  }

  function initCounters() {
    var els = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
    if (!els.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) { els.forEach(animateCount); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { animateCount(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.3 });
    els.forEach(function (el) { io.observe(el); });
  }

  function initParallax() {
    if (reduceMotion) return;
    var art = document.querySelector('.hero-art');
    if (!art) return;
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        if (activeTab === 'home') {
          var y = Math.max(-10, Math.min(16, window.scrollY * 0.08));
          art.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0)';
        }
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ============================================================
     이벤트 바인딩
  ============================================================ */
  function bindEvents() {
    // 탭바
    var tabBtns = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { switchTab(btn.dataset.tabTarget); });
      })(tabBtns[i]);
    }

    // 홈 헤더
    var regionChip = document.getElementById('regionChip');
    if (regionChip) regionChip.addEventListener('click', openRegionSheet);
    var bellBtn = document.getElementById('bellBtn');
    if (bellBtn) bellBtn.addEventListener('click', openNotificationsSheet);
    var homeSearch = document.getElementById('homeSearchBtn');
    if (homeSearch) homeSearch.addEventListener('click', function () {
      switchTab('managers');
      setTimeout(function () {
        var input = document.getElementById('mgrSearch');
        if (input) { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }
      }, 120);
    });

    // 홈 히어로 · 안심 배너
    var heroCta = document.getElementById('heroCta');
    if (heroCta) heroCta.addEventListener('click', function () {
      goManagersWithFilter('tomorrowAm', '내일 오전에 가능한 매니저를 먼저 보여드려요');
    });
    var trustBanner = document.getElementById('trustBanner');
    if (trustBanner) trustBanner.addEventListener('click', openTrustSheet);

    // 매니저 탭
    var mgrBack = document.getElementById('mgrBackBtn');
    if (mgrBack) mgrBack.addEventListener('click', function () { switchTab('home'); });
    var mgrReset = document.getElementById('mgrResetBtn');
    if (mgrReset) mgrReset.addEventListener('click', function () { resetManagerFilters(false); });
    var mgrSearch = document.getElementById('mgrSearch');
    var mgrSearchClear = document.getElementById('mgrSearchClear');
    if (mgrSearch) mgrSearch.addEventListener('input', function () {
      query = mgrSearch.value;
      if (mgrSearchClear) mgrSearchClear.hidden = !query;
      renderManagers();
    });
    if (mgrSearchClear) mgrSearchClear.addEventListener('click', function () {
      query = '';
      mgrSearch.value = '';
      mgrSearchClear.hidden = true;
      renderManagers();
      mgrSearch.focus();
    });
    var filterChips = document.querySelectorAll('.filter-chip');
    for (var f = 0; f < filterChips.length; f++) {
      (function (chip) {
        chip.addEventListener('click', function () {
          var key = chip.dataset.filter;
          filters[key] = !filters[key];
          renderManagers();
        });
      })(filterChips[f]);
    }
    var sortBtn = document.getElementById('sortBtn');
    if (sortBtn) sortBtn.addEventListener('click', function () {
      sortIndex = (sortIndex + 1) % SORT_OPTIONS.length;
      renderManagers();
    });
    var mgrList = document.getElementById('mgrList');
    if (mgrList) mgrList.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-manager]');
      if (btn) openManagerSheet(btn.dataset.manager);
    });
    var emptyReset = document.getElementById('emptyResetBtn');
    if (emptyReset) emptyReset.addEventListener('click', function () { resetManagerFilters(false); });

    // 리포트
    var gInput = document.getElementById('guardianPhotoInput');
    if (gInput) gInput.addEventListener('change', function () {
      var f = gInput.files && gInput.files[0];
      gInput.value = '';
      if (f) handleGuardianPhotoPick(f);
    });
    bindPhotoViewer();
    var reportDates = document.getElementById('reportDates');
    if (reportDates) reportDates.addEventListener('click', function (e) {
      var b = e.target.closest('[data-date-idx]');
      if (!b) return;
      reportIdx = parseInt(b.dataset.dateIdx, 10) || 0;
      replyEditing = false;
      var input = document.getElementById('replyInput');
      if (input) input.value = '';
      renderReport();
    });
    var timeline = document.getElementById('reportTimeline');
    if (timeline) timeline.addEventListener('click', function (e) {
      var memBtn = e.target.closest('[data-memorize]');
      if (memBtn) {
        var repM = REPORTS[reportIdx];
        var idM = memBtn.dataset.memorize;
        var hit = null;
        if (repM && repM.items) {
          for (var mi = 0; mi < repM.items.length; mi++) if (repM.items[mi].id === idM) hit = repM.items[mi];
        }
        if (!hit || !hit.memory) return;
        if (findNotebookByText(hit.memory.text)) { toast('이미 수첩에 기억하고 있어요'); renderReportTimeline(); return; }
        addNotebookItem(hit.memory.cat, hit.memory.text, 'report');
        markNotebookSaved();
        renderReportTimeline();
        renderNotebook();
        toast('케어 수첩에 기억했어요');
        return;
      }
      var btn = e.target.closest('[data-check-item]');
      if (!btn) return;
      var rep = REPORTS[reportIdx];
      var id = btn.dataset.checkItem;
      var key = reportCheckKey(rep, id);
      if (lsGet(key) === '1') lsRemove(key); else lsSet(key, '1');
      renderReportTimeline();
    });
    var quickReplies = document.getElementById('quickReplies');
    if (quickReplies) quickReplies.addEventListener('click', function (e) {
      var chip = e.target.closest('[data-quick-reply]');
      if (!chip) return;
      var input = document.getElementById('replyInput');
      if (input) {
        input.value = chip.dataset.quickReply;
        try { input.focus({ preventScroll: true }); } catch (err) { input.focus(); }
      }
    });
    var replySaved = document.getElementById('replySaved');
    if (replySaved) replySaved.addEventListener('click', function (e) {
      if (!e.target.closest('[data-edit-reply]')) return;
      replyEditing = true;
      var rep = REPORTS[reportIdx];
      var saved = lsGetJSON(reportReplyKey(rep));
      var input = document.getElementById('replyInput');
      if (input) input.value = saved ? saved.text : '';
      renderReportReply();
      if (input) {
        var cit = document.getElementById('replyInput');
        if (cit) { try { cit.focus({ preventScroll: true }); } catch (err) { cit.focus(); } }
      }
    });
    var replySend = document.getElementById('replySendBtn');
    if (replySend) replySend.addEventListener('click', function () {
      var input = document.getElementById('replyInput');
      var text = input ? input.value.trim() : '';
      if (!text) { toast('답장을 입력해주세요'); if (input) input.focus(); return; }
      var rep = REPORTS[reportIdx];
      lsSet(reportReplyKey(rep), JSON.stringify({ text: text, at: nowStamp() }));
      replyEditing = false;
      if (input) input.value = '';
      renderReportReply();
      toast('매니저에게 답장을 남겼어요');
    });

    // 내 신청
    var appsList = document.getElementById('appsList');
    if (appsList) appsList.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-app-act]');
      if (!btn) return;
      var id = btn.dataset.appId;
      if (btn.dataset.appAct === 'detail') openAppDetailSheet(id);
      else if (btn.dataset.appAct === 'cancel') openCancelSheet(id);
      else if (btn.dataset.appAct === 'receipt') openReceiptSheet(id);
      else if (btn.dataset.appAct === 'paycancel') openPayCancelSheet(id);
    });
    var emptyAppsMgr = document.getElementById('emptyAppsMgrBtn');
    if (emptyAppsMgr) emptyAppsMgr.addEventListener('click', function () { switchTab('managers'); });
    var memoSave = document.getElementById('memoSaveBtn');
    if (memoSave) memoSave.addEventListener('click', saveMemo);
    bindNotebookEvents();
    var memoHospital = document.getElementById('memoHospital');
    var memoNotes = document.getElementById('memoNotes');
    [memoHospital, memoNotes].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', function () {
        var saved = document.getElementById('memoSaved');
        if (saved) saved.hidden = true;
      });
    });

    // 문서 전체 위임: 랜덤 배정 · 인증 · 이용안내 · 빠른 메뉴
    document.addEventListener('click', function (e) {
      var rnd = e.target.closest('[data-open-random]');
      if (rnd) { openRandomSheet(); return; }
      var trust = e.target.closest('[data-open-trust]');
      if (trust) { openTrustSheet(); return; }
      var notice = e.target.closest('[data-open-notice]');
      if (notice) { openNoticeSheet(); return; }
      var quick = e.target.closest('[data-quick]');
      if (quick) { handleQuick(quick.dataset.quick); return; }
      var kakaoTab = e.target.closest('[data-kakao-view]');
      if (kakaoTab) { kakaoView = kakaoTab.dataset.kakaoView; renderKakaoPreview(); return; }
      var rPhoto = e.target.closest('[data-report-photo]');
      if (rPhoto) { openReportPhotoViewer(rPhoto.dataset.reportPhoto); return; }
      var kkPhoto = e.target.closest('[data-kakao-photo]');
      if (kkPhoto) { openReportPhotoViewer(kkPhoto.dataset.kakaoPhoto); return; }
      var pRemove = e.target.closest('[data-photo-remove]');
      if (pRemove) {
        var repR = REPORTS[reportIdx];
        if (repR) { lsRemove(reportPhotoKey(repR)); renderReportPhotos(); renderKakaoPreview(); toast('보호자 사진을 뺐어요'); }
        return;
      }
      var kkDetail = e.target.closest('[data-kakao-detail]');
      if (kkDetail) {
        var grid = document.querySelector('.report-grid');
        if (grid) { try { grid.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); } catch (err) { grid.scrollIntoView(); } }
        toast('안심 리포트 상세로 이동했어요');
        return;
      }
      var kkPhotos = e.target.closest('[data-kakao-photos]');
      if (kkPhotos) {
        var repK = REPORTS[reportIdx];
        var keysK = repK ? kakaoPhotoKeys(repK) : [];
        if (keysK.length) openReportPhotoViewer(keysK[0]);
        else {
          var gridK = document.querySelector('.report-grid');
          if (gridK) { try { gridK.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); } catch (err) { gridK.scrollIntoView(); } }
        }
        return;
      }
      var kkReport = e.target.closest('[data-kakao-report]');
      if (kkReport) {
        var sum = document.getElementById('reportSummary');
        if (sum) { try { sum.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); } catch (err) { sum.scrollIntoView(); } }
        toast('오늘의 안심 리포트로 이동했어요');
        return;
      }
    });
    bindKakaoEvents();
  }

  /* ============================================================
     운영 관리자 콘솔 (독립 화면 · 배정 관리 / 케어 수첩 CRM / 알림톡 현황)
  ============================================================ */
  var ADMIN_TABS = ['assign', 'crm', 'kakao'];
  var ADMIN_STATUSES = ['배정 대기', '매니저 확정', '돌봄 완료'];
  var ADMIN_ELDERS = [
    { id: 'kim', name: '김○○ 어르신', age: 78, guardian: '이○○ 보호자', badge: '단골', badgeCls: 'is-regular', region: '천안시 서북구', real: true },
    { id: 'park', name: '박철수 어르신', age: 81, guardian: '박지민 보호자', badge: '누적 5회 · VIP', badgeCls: 'is-vip', region: '천안시 서북구', real: false },
    { id: 'okja', name: '이옥자 어르신', age: 74, guardian: '최수진 보호자', badge: '누적 2회', badgeCls: 'is-regular', region: '천안시 동남구', real: false }
  ];
  var adminOpen = false;
  var adminTab = 'assign';
  var adminCrmElder = 'kim';
  var adminCrmCat = 'meal';
  var adminLastFocus = null;
  var adminSampleCache = null;

  function getAdminElder(id) {
    for (var i = 0; i < ADMIN_ELDERS.length; i++) if (ADMIN_ELDERS[i].id === id) return ADMIN_ELDERS[i];
    return ADMIN_ELDERS[0];
  }
  function adminInitial(name) {
    return String(name || '').replace(/\s*어르신\s*$/, '').slice(0, 1) || '어';
  }
  function adminStatusOf(app) {
    if (app && app.adminStatus) return app.adminStatus;
    if (app && app.kind === 'direct') return '매니저 확정';
    return '배정 대기';
  }
  function adminStatusCls(st) {
    if (st === '돌봄 완료') return 'is-done';
    if (st === '매니저 확정') return 'is-confirmed';
    return 'is-pending';
  }

  function adminSampleDefaults() {
    var d1 = addDays(TODAY, 1);
    var d2 = addDays(TODAY, 2);
    var now = Date.now();
    return [
      {
        id: 'sample-park', storageKey: 'dahome_admin_sampleapp_park', sample: true,
        elderId: 'park', elderName: '박철수 어르신', guardianName: '박지민 보호자',
        kind: 'random', managerId: 'kim', managerName: '김순자',
        serviceId: 'hospital', serviceName: '외래 동행 3시간', hours: 3, hourly: 18000,
        dateLabel: dateLabel(d1), scheduleText: dateLabel(d1) + ' 오전 9:00', region: '천안시 서북구',
        basePrice: 54000, price: 45900, discountRate: 15, saved: 8100,
        paymentMethod: 'tosspay', paymentMethodLabel: '토스페이', paymentStatus: 'paid', approvalNo: '48213077',
        paidAt: new Date(now - 50 * 60000).toISOString(), createdAt: new Date(now - 52 * 60000).toISOString(),
        adminStatus: '배정 대기'
      },
      {
        id: 'sample-okja', storageKey: 'dahome_admin_sampleapp_okja', sample: true,
        elderId: 'okja', elderName: '이옥자 어르신', guardianName: '최수진 보호자',
        kind: 'direct', managerId: 'park', managerName: '박미영',
        serviceId: 'meal', serviceName: '식사·생활 2시간', hours: 2, hourly: 19000,
        dateLabel: dateLabel(d2), scheduleText: dateLabel(d2) + ' 오후 2:00', region: '천안시 동남구',
        basePrice: 38000, price: 38000, discountRate: 0, saved: 0,
        paymentMethod: 'card', paymentMethodLabel: '신용/체크카드', paymentStatus: 'paid', approvalNo: '77310264',
        paidAt: new Date(now - 140 * 60000).toISOString(), createdAt: new Date(now - 142 * 60000).toISOString(),
        adminStatus: '매니저 확정'
      }
    ];
  }
  function getAdminSampleApps() {
    if (adminSampleCache) return adminSampleCache;
    var defs = adminSampleDefaults();
    adminSampleCache = defs.map(function (def) {
      var saved = lsGetJSON(def.storageKey);
      if (saved && typeof saved === 'object') {
        var merged = {};
        for (var k in def) if (Object.prototype.hasOwnProperty.call(def, k)) merged[k] = def[k];
        for (var k2 in saved) if (Object.prototype.hasOwnProperty.call(saved, k2)) merged[k2] = saved[k2];
        merged.sample = true;
        return merged;
      }
      return def;
    });
    return adminSampleCache;
  }
  function saveAdminSampleApp(app) {
    var copy = {};
    for (var k in app) {
      if (Object.prototype.hasOwnProperty.call(app, k) && k !== '_source' && k !== '_key') copy[k] = app[k];
    }
    lsSet(app.storageKey, JSON.stringify(copy));
  }
  function getAdminApps() {
    var real = getApplications();
    for (var i = 0; i < real.length; i++) real[i]._source = 'real';
    var samples = getAdminSampleApps();
    for (var j = 0; j < samples.length; j++) samples[j]._source = 'sample';
    return real.concat(samples);
  }
  function adminUidOf(app) { return app._source + ':' + app.id; }
  function adminFindAppByUid(uid) {
    var parts = String(uid || '').split(':');
    var source = parts[0];
    var id = parts.slice(1).join(':');
    var apps = getAdminApps();
    for (var i = 0; i < apps.length; i++) {
      if (apps[i]._source === source && apps[i].id === id) return apps[i];
    }
    return null;
  }
  function updateAdminApp(uid, patch) {
    var parts = String(uid || '').split(':');
    var source = parts[0];
    var id = parts.slice(1).join(':');
    if (source === 'sample') {
      var samples = getAdminSampleApps();
      var appS = null;
      for (var i = 0; i < samples.length; i++) if (samples[i].id === id) appS = samples[i];
      if (!appS) return null;
      for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) appS[k] = patch[k];
      appS.adminUpdatedAt = new Date().toISOString();
      saveAdminSampleApp(appS);
      return appS;
    }
    var apps = getApplications();
    var appR = null;
    for (var j = 0; j < apps.length; j++) if (apps[j].id === id) appR = apps[j];
    if (!appR) return null;
    for (var k2 in patch) if (Object.prototype.hasOwnProperty.call(patch, k2)) appR[k2] = patch[k2];
    appR.adminUpdatedAt = new Date().toISOString();
    delete appR._key;
    saveAppRecord(appR);
    return appR;
  }

  /* ---------- ① 오늘 배정 · 신청 관리 ---------- */
  function adminAssignCardHtml(app) {
    var uid = adminUidOf(app);
    var st = adminStatusOf(app);
    var elderName = app.sample ? app.elderName : '김○○ 어르신';
    var guardianName = app.sample ? app.guardianName : '이○○ 보호자';
    var srcChip = app.sample
      ? '<span class="admin-src-chip is-sample">샘플 고객</span>'
      : '<span class="admin-src-chip is-real">실제 신청</span>';
    var kindBadge = app.kind === 'random'
      ? '<span class="badge-random">⚡ 빠른 랜덤 배정 (15% 할인)</span>'
      : '<span class="tag tag--line">직접 선택</span>';
    var payBadge = paymentBadgeHtml(app);
    var priceHtml = won(app.price) + (app.saved > 0 ? '<s>' + won(app.basePrice) + '</s>' : '');
    var noteHtml = app.note ? '<p class="app-note"><strong>요청 메모</strong> · ' + esc(app.note) + '</p>' : '';
    var mgrOpts = MANAGERS.map(function (m) {
      return '<option value="' + esc(m.id) + '"' + (m.id === app.managerId ? ' selected' : '') + '>' + esc(m.name) + ' · ' + esc(m.role) + '</option>';
    }).join('');
    var stepsHtml = ADMIN_STATUSES.map(function (s, i) {
      var on = s === st;
      return (i > 0 ? '<span class="admin-step-arrow" aria-hidden="true"><svg class="glyph gf-13" aria-hidden="true"><use href="#glyph-arrow-right"></use></svg></span>' : '') +
        '<button type="button" class="admin-step-btn' + (on ? ' is-active' : '') + '" data-admin-status="' + esc(s) + '" data-app-uid="' + esc(uid) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(s) + '</button>';
    }).join('');
    return '<article class="admin-assign-card" data-assign-uid="' + esc(uid) + '">' +
      '<div class="admin-assign-top">' +
        '<span class="admin-elder-avatar" aria-hidden="true">' + esc(adminInitial(elderName)) + '</span>' +
        '<div class="admin-assign-title">' +
          '<div class="admin-assign-name-row"><h3>' + esc(elderName) + '</h3>' + srcChip + '</div>' +
          '<p class="admin-assign-sub">' + esc(guardianName) + ' · ' + esc(fmtDateTime(app.createdAt)) + ' 신청</p>' +
        '</div>' +
        '<span class="admin-status-badge ' + adminStatusCls(st) + '">' + esc(st) + '</span>' +
      '</div>' +
      '<div class="app-badges">' + payBadge + kindBadge + '</div>' +
      '<div class="admin-kv-grid">' +
        '<div class="admin-kv"><span>서비스</span><strong>' + esc(app.serviceName || '') + '</strong></div>' +
        '<div class="admin-kv"><span>일정</span><strong>' + esc(app.scheduleText || '') + '</strong></div>' +
        '<div class="admin-kv"><span>지역</span><strong>' + esc(app.region || region) + '</strong></div>' +
        '<div class="admin-kv"><span>금액</span><strong>' + priceHtml + '</strong></div>' +
      '</div>' +
      noteHtml +
      '<div class="admin-manager-row">' +
        '<label class="admin-field-label" for="adminMgrSel-' + esc(uid).replace(/[^a-zA-Z0-9_-]/g, '-') + '">배정 매니저 확정 / 변경</label>' +
        '<div class="admin-select-wrap">' +
          '<select class="admin-select" id="adminMgrSel-' + esc(uid).replace(/[^a-zA-Z0-9_-]/g, '-') + '" data-admin-manager="' + esc(uid) + '" aria-label="' + esc(elderName) + ' 배정 매니저 선택">' + mgrOpts + '</select>' +
          '<svg class="glyph gf-16 admin-select-chev" aria-hidden="true"><use href="#glyph-chevron-down"></use></svg>' +
        '</div>' +
      '</div>' +
      '<div class="admin-status-block">' +
        '<span class="admin-field-label">진행 상태 <small style="font-weight:600;color:var(--muted)">(결제·돌봄 진행 단계)</small></span>' +
        '<div class="admin-step-group" role="group" aria-label="' + esc(elderName) + ' 진행 상태 변경">' + stepsHtml + '</div>' +
      '</div>' +
    '</article>';
  }
  function renderAdminAssign() {
    var statsEl = document.getElementById('adminAssignStats');
    var listEl = document.getElementById('adminAssignList');
    if (!listEl) return;
    var apps = getAdminApps();
    var counts = { '배정 대기': 0, '매니저 확정': 0, '돌봄 완료': 0 };
    apps.forEach(function (a) {
      var s = adminStatusOf(a);
      if (counts[s] == null) counts[s] = 0;
      counts[s]++;
    });
    if (statsEl) {
      statsEl.innerHTML =
        '<div class="admin-stat"><span>전체 신청</span><strong>' + apps.length + '건</strong></div>' +
        '<div class="admin-stat is-pending"><span>배정 대기</span><strong>' + counts['배정 대기'] + '건</strong></div>' +
        '<div class="admin-stat is-confirmed"><span>매니저 확정</span><strong>' + counts['매니저 확정'] + '건</strong></div>' +
        '<div class="admin-stat is-done"><span>돌봄 완료</span><strong>' + counts['돌봄 완료'] + '건</strong></div>';
    }
    listEl.innerHTML = apps.map(adminAssignCardHtml).join('');
  }

  /* ---------- ② 단골 고객 · 호텔식 케어 수첩 CRM ---------- */
  function crmIsReal(elderId) { return elderId === 'kim'; }
  function crmMetaKey(elderId, kind) { return 'dahome_admincrm_' + elderId + '_' + kind; }
  function crmItemKey(elderId, kind, id) { return 'dahome_admincrm_' + elderId + '_' + kind + '_' + id; }

  function ensureAdminCrmSeeded() {
    if (lsGet('dahome_admincrm_seeded') === '1') return;
    var base = Date.now() - 50000;
    var seeds = [
      ['park', 'nb', 'park1', { cat: 'meal', text: '저염식 필수' }],
      ['park', 'nb', 'park2', { cat: 'walk', text: '휠체어 대여 필요' }],
      ['park', 'nb', 'park3', { cat: 'med', text: '단국대병원 신장내과 정기 외래' }],
      ['park', 'memo', 'parkm1', { text: '투석 전날 저녁에는 짠 음식을 드시지 않도록 먼저 안내해 주세요' }],
      ['okja', 'nb', 'okja1', { cat: 'med', text: '순천향대병원 외래 동행' }],
      ['okja', 'nb', 'okja2', { cat: 'talk', text: '보청기 왼쪽 착용' }],
      ['okja', 'nb', 'okja3', { cat: 'talk', text: '보호자 퇴근 후 19시 통화' }],
      ['okja', 'memo', 'okjam1', { text: '보호자님과의 통화는 퇴근 후 19시가 가장 잘 받으세요' }]
    ];
    seeds.forEach(function (row, i) {
      var key = crmItemKey(row[0], row[1], row[2]);
      if (lsGet(key) != null) return;
      var data = row[3];
      var obj = { id: row[2], text: data.text, ts: base + i };
      if (row[1] === 'nb') { obj.cat = data.cat; obj.src = 'seed'; obj.at = ''; }
      else { obj.author = '관리자'; obj.at = nowStamp(); }
      lsSet(key, JSON.stringify(obj));
    });
    lsSet(crmMetaKey('park', 'hospital'), '단국대병원 신장내과');
    lsSet(crmMetaKey('park', 'notes'), '저염식 필수 · 휠체어 대여 필요');
    lsSet(crmMetaKey('park', 'basic_at'), nowStamp());
    lsSet(crmMetaKey('park', 'pin'), '1');
    lsSet(crmMetaKey('okja', 'hospital'), '순천향대병원');
    lsSet(crmMetaKey('okja', 'notes'), '보청기 왼쪽 착용 · 보호자 퇴근 후 19시 통화');
    lsSet(crmMetaKey('okja', 'basic_at'), nowStamp());
    lsSet(crmMetaKey('okja', 'pin'), '0');
    lsSet('dahome_admincrm_seeded', '1');
  }

  function crmGetItems(elderId) {
    if (crmIsReal(elderId)) return getNotebookItems();
    var out = collectByPrefix('dahome_admincrm_' + elderId + '_nb_');
    out.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
    return out;
  }
  function crmFindItemByText(elderId, text) {
    var t = String(text || '').trim();
    if (!t) return null;
    var items = crmGetItems(elderId);
    for (var i = 0; i < items.length; i++) if (String(items[i].text || '').trim() === t) return items[i];
    return null;
  }
  function crmAddItem(elderId, cat, text) {
    text = String(text || '').trim();
    if (!text) return { dup: false, added: false };
    if (crmFindItemByText(elderId, text)) return { dup: true, added: false };
    if (crmIsReal(elderId)) { addNotebookItem(cat, text, 'manual'); return { dup: false, added: true }; }
    var id = 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var it = { id: id, cat: nbCat(cat).id, text: text, src: 'manual', at: nowStamp(), ts: Date.now() };
    lsSet(crmItemKey(elderId, 'nb', id), JSON.stringify(it));
    return { dup: false, added: true };
  }
  function crmGetMemos(elderId) {
    if (crmIsReal(elderId)) return getAdminMemos();
    var out = collectByPrefix('dahome_admincrm_' + elderId + '_memo_');
    out.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    return out;
  }
  function crmAddMemo(elderId, text) {
    text = String(text || '').trim();
    if (!text) return false;
    var id = 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var key = crmIsReal(elderId) ? ('dahome_adminmemo_' + id) : crmItemKey(elderId, 'memo', id);
    lsSet(key, JSON.stringify({ id: id, text: text, at: nowStamp(), author: '관리자', ts: Date.now() }));
    return true;
  }
  function crmGetPin(elderId) {
    if (crmIsReal(elderId)) return lsGet('dahome_handover_pin') === '1';
    return lsGet(crmMetaKey(elderId, 'pin')) === '1';
  }
  function crmSetPin(elderId, on) {
    if (crmIsReal(elderId)) lsSet('dahome_handover_pin', on ? '1' : '0');
    else lsSet(crmMetaKey(elderId, 'pin'), on ? '1' : '0');
  }
  function crmGetMeta(elderId, kind) {
    if (crmIsReal(elderId)) {
      if (kind === 'hospital') return lsGet('dahome_care_hospital') || '';
      if (kind === 'notes') return lsGet('dahome_care_notes') || '';
      if (kind === 'basic_at') return lsGet('dahome_care_memo_at') || '';
    }
    return lsGet(crmMetaKey(elderId, kind)) || '';
  }
  function syncGuardianAfterCrm() {
    renderApps();
    syncMemoFields();
    try { renderReportTimeline(); } catch (e) {}
  }
  function crmSaveBasic(elderId, hospital, notes) {
    var at = nowStamp();
    if (crmIsReal(elderId)) {
      lsSet('dahome_care_hospital', hospital);
      lsSet('dahome_care_notes', notes);
      lsSet('dahome_care_memo_at', at);
      syncGuardianAfterCrm();
    } else {
      lsSet(crmMetaKey(elderId, 'hospital'), hospital);
      lsSet(crmMetaKey(elderId, 'notes'), notes);
      lsSet(crmMetaKey(elderId, 'basic_at'), at);
    }
  }

  function adminCrmDetailHtml(elder) {
    var isReal = crmIsReal(elder.id);
    var items = crmGetItems(elder.id);
    var memos = crmGetMemos(elder.id);
    var pinned = crmGetPin(elder.id);
    var hospital = crmGetMeta(elder.id, 'hospital');
    var notes = crmGetMeta(elder.id, 'notes');
    var appsCount = isReal ? getApplications().length : 0;
    var badgeText = isReal ? (appsCount > 0 ? '단골' : '첫 돌봄 준비') : elder.badge;
    var countText = isReal
      ? (appsCount > 0 ? '누적 이용 ' + appsCount + '회 · 단골 고객' : '누적 이용 0회 · 첫 돌봄 준비')
      : (elder.id === 'park' ? '누적 이용 5회 · VIP 고객' : '누적 이용 2회');

    var syncNote = isReal
      ? '<div class="admin-sync-note">' +
          '<p><strong>내 신청 탭과 실시간 연결</strong><br>김○○ 어르신의 케어 수첩·관리자 내부 메모·고정 핀·기본 메모는 보호자 화면 [내 신청]의 어르신 케어 수첩과 같은 데이터예요. 여기서 고치면 보호자 화면에도 바로 반영돼요.</p>' +
          '<button type="button" class="admin-sync-link" data-admin-go-apps>내 신청 탭에서 확인 <svg class="glyph gf-14" aria-hidden="true"><use href="#glyph-arrow-right"></use></svg></button>' +
        '</div>'
      : '';
    var pinBanner = '<div class="handover-pin-banner"' + (pinned ? '' : ' hidden') + '>' +
      '<span class="hp-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15.5 3.5 20.5 8.5 18.6 10.4 17.4 9.2 13.2 13.4 14.2 17 12.5 18.7 8.3 14.5 3.8 19 3.2 18.4 7.7 13.9 3.5 9.7 5.2 8 8.8 9 13 4.8 11.8 3.6 13.7 1.7Z" fill="currentColor"/></svg></span>' +
      '<div><strong>고정된 중요 인수인계</strong><span>' + esc(memos.length ? ('최신 메모 · ' + memos[0].text) : ('새 매니저 배정 시 이 수첩과 기억 ' + items.length + '건을 가장 먼저 확인해요')) + '</span></div>' +
    '</div>';
    var pinRow = '<div class="handover-pin-row">' +
      '<div class="handover-pin-text"><strong>고정(Pin) 중요 인수인계</strong><span>켜 두면 배정 매니저에게 이 수첩을 맨 먼저 보여드려요</span></div>' +
      '<button type="button" class="toggle-switch' + (pinned ? ' is-on' : '') + '" data-admin-pin-toggle role="switch" aria-checked="' + (pinned ? 'true' : 'false') + '" aria-label="고정(Pin) 중요 인수인계"><span class="toggle-knob" aria-hidden="true"></span></button>' +
    '</div>';

    var tags = [];
    if (hospital) tags.push('#' + hospital.replace(/\s+/g, '_'));
    if (pinned) tags.push('#중요_인수인계_고정');
    tags.push(isReal ? '#단골_고객' : '#호텔식_케어_고객');
    var prefTags = tags.map(function (t) { return '<span class="pref-tag">' + esc(t) + '</span>'; }).join('');
    var catPills = NB_CATS.map(function (c) {
      var n = items.filter(function (it) { return it.cat === c.id; }).length;
      return '<span class="admin-cat-pill"><span class="nb-group-ic"><svg class="glyph" aria-hidden="true"><use href="#glyph-' + c.icon + '"></use></svg></span>' + c.label + ' <strong>' + n + '</strong></span>';
    }).join('');
    var basicBlock = '<section class="admin-block" aria-labelledby="adminCrmBasicTitle">' +
      '<h3 class="admin-block__title" id="adminCrmBasicTitle">기본 메모 · 선호 태그</h3>' +
      '<div class="pref-tags">' + prefTags + '</div>' +
      '<div class="admin-cat-summary">' + catPills + '</div>' +
      '<label class="field-label" for="adminCrmHospital">자주 가는 병원</label>' +
      '<input class="text-input" id="adminCrmHospital" type="text" maxlength="60" autocomplete="off" placeholder="예: 단국대병원 신장내과" value="' + esc(hospital) + '">' +
      '<label class="field-label" for="adminCrmNotes">주의사항 · 요청사항</label>' +
      '<textarea class="text-area" id="adminCrmNotes" rows="2" maxlength="400" placeholder="예: 저염식 필수 · 휠체어 대여 필요">' + esc(notes) + '</textarea>' +
      '<button type="button" class="btn-soft btn-full admin-basic-save" data-admin-basic-save>기본 메모 저장</button>' +
    '</section>';

    var groupsHtml = NB_CATS.map(function (c) {
      var list = items.filter(function (it) { return it.cat === c.id; });
      return '<div class="nb-group" data-crm-group="' + c.id + '">' +
        '<div class="nb-group-head">' +
          '<span class="nb-group-ic"><svg class="glyph" aria-hidden="true"><use href="#glyph-' + c.icon + '"></use></svg></span>' +
          '<span class="nb-group-name">' + esc(c.label) + '</span>' +
          '<span class="nb-group-count">' + list.length + '</span>' +
        '</div>' +
        (list.length
          ? '<div class="nb-chip-list">' + list.map(function (it) {
              return '<span class="nb-chip nb-chip--' + c.id + '">' +
                '<span class="nb-chip-text">' + esc(it.text) + '</span>' +
                '<button type="button" class="nb-chip-del" data-crm-nb-del="' + esc(it._key) + '" aria-label="' + esc(it.text) + ' 기억 삭제"><svg class="glyph gf-13" aria-hidden="true"><use href="#glyph-x"></use></svg></button>' +
              '</span>';
            }).join('') + '</div>'
          : '<p class="nb-group-empty">아직 기억한 내용이 없어요</p>') +
      '</div>';
    }).join('');
    var catsHtml = NB_CATS.map(function (c) {
      var on = adminCrmCat === c.id;
      return '<button type="button" class="nb-cat-chip' + (on ? ' is-selected' : '') + '" role="radio" aria-checked="' + (on ? 'true' : 'false') + '" data-crm-cat="' + c.id + '">' + esc(c.label) + '</button>';
    }).join('');
    var nbBlock = '<section class="admin-block" aria-labelledby="adminCrmNbTitle">' +
      '<h3 class="admin-block__title" id="adminCrmNbTitle">카테고리별 취향 · 주의사항</h3>' +
      '<div class="nb-groups" style="margin-top:0">' + groupsHtml + '</div>' +
      '<div class="nb-add">' +
        '<p class="field-label">새 기억 추가</p>' +
        '<div class="nb-cat-row" role="radiogroup" aria-label="기억 카테고리">' + catsHtml + '</div>' +
        '<div class="nb-add-row">' +
          '<label class="sr-only" for="adminCrmNbInput">기억할 내용</label>' +
          '<input class="text-input" id="adminCrmNbInput" type="text" maxlength="80" autocomplete="off" placeholder="예: 저염식만 드셔야 해요">' +
          '<button type="button" class="btn-primary nb-add-btn" data-crm-nb-add>기억 추가</button>' +
        '</div>' +
      '</div>' +
    '</section>';

    var memoListHtml = memos.map(function (mm) {
      return '<article class="admin-memo-item" role="listitem">' +
        '<div class="admin-memo-head">' +
          '<span class="admin-memo-author">' + esc(mm.author || '관리자') + '</span>' +
          '<span class="admin-memo-at">' + esc(mm.at || '') + '</span>' +
          '<button type="button" class="admin-memo-del" data-crm-memo-del="' + esc(mm._key) + '" aria-label="인수인계 메모 삭제"><svg class="glyph gf-14" aria-hidden="true"><use href="#glyph-x"></use></svg></button>' +
        '</div>' +
        '<p class="admin-memo-text">' + esc(mm.text) + '</p>' +
      '</article>';
    }).join('');
    var memoBlock = '<section class="admin-block" aria-labelledby="adminCrmMemoTitle">' +
      '<h3 class="admin-block__title" id="adminCrmMemoTitle">관리자 내부 인수인계 메모</h3>' +
      '<label class="field-label" for="adminCrmMemoInput">새 매니저 배정 시 꼭 전달할 내용</label>' +
      '<textarea class="text-area" id="adminCrmMemoInput" rows="3" maxlength="300" placeholder="예: 낯선 사람을 조심하시니 문을 열고 먼저 웃으며 인사해 주세요"></textarea>' +
      '<button type="button" class="btn-primary btn-full admin-memo-add" data-crm-memo-add>인수인계 메모 저장</button>' +
      '<p class="admin-memo-empty"' + (memos.length ? ' hidden' : '') + '>아직 작성한 인수인계 메모가 없어요.</p>' +
      '<div class="admin-memo-list" role="list">' + memoListHtml + '</div>' +
    '</section>';

    return '<div class="admin-crm-panel">' +
      '<div class="admin-crm-head">' +
        '<span class="admin-elder-avatar admin-elder-avatar--lg" aria-hidden="true">' + esc(adminInitial(elder.name)) + '</span>' +
        '<div class="admin-crm-head__body">' +
          '<div class="admin-crm-name-row"><h2>' + esc(elder.name) + '</h2><span class="admin-elder-badge ' + elder.badgeCls + '">' + esc(badgeText) + '</span></div>' +
          '<p>' + elder.age + '세 · ' + esc(elder.guardian) + ' · ' + esc(elder.region) + '</p>' +
          '<p class="admin-crm-count">' + esc(countText) + ' · 케어 기억 ' + items.length + '건 · 인수인계 메모 ' + memos.length + '건</p>' +
        '</div>' +
      '</div>' +
      syncNote +
      pinBanner +
      pinRow +
      basicBlock +
      nbBlock +
      memoBlock +
    '</div>';
  }

  function renderAdminCrm() {
    var listEl = document.getElementById('adminCrmList');
    var detailEl = document.getElementById('adminCrmDetail');
    if (!listEl || !detailEl) return;
    ensureAdminCrmSeeded();
    var elder = getAdminElder(adminCrmElder);
    var realApps = getApplications().length;
    listEl.innerHTML = ADMIN_ELDERS.map(function (e) {
      var isReal = crmIsReal(e.id);
      var items = crmGetItems(e.id);
      var memos = crmGetMemos(e.id);
      var pinned = crmGetPin(e.id);
      var on = e.id === adminCrmElder;
      var badgeText = isReal ? (realApps > 0 ? '단골' : '첫 돌봄 준비') : e.badge;
      return '<button type="button" class="admin-elder-card' + (on ? ' is-active' : '') + '" data-admin-elder="' + e.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="admin-elder-avatar" aria-hidden="true">' + esc(adminInitial(e.name)) + '</span>' +
        '<span class="admin-elder-card__body">' +
          '<span class="admin-elder-card__top"><strong>' + esc(e.name) + '</strong><span class="admin-elder-badge ' + e.badgeCls + '">' + esc(badgeText) + '</span></span>' +
          '<span class="admin-elder-card__meta">' + e.age + '세 · ' + esc(e.guardian) + ' · ' + esc(e.region) + '</span>' +
          '<span class="admin-elder-card__stats">케어 기억 ' + items.length + '건 · 인수인계 ' + memos.length + '건 · 고정 핀 ' + (pinned ? '켜짐' : '꺼짐') + '</span>' +
        '</span>' +
        '<svg class="glyph gf-16" aria-hidden="true"><use href="#glyph-chevron-right"></use></svg>' +
      '</button>';
    }).join('');
    detailEl.innerHTML = adminCrmDetailHtml(elder);
  }

  /* ---------- ③ 카톡 알림톡 발송 현황 ---------- */
  function adminKkResendKey(id) { return 'dahome_admin_kkresend_' + id; }
  function getAdminKkResend(id) {
    var o = lsGetJSON(adminKkResendKey(id));
    return (o && o.count) ? o : null;
  }
  function adminKakaoLogs() {
    var rawPhone = lsGet('dahome_kakao_phone') || '';
    var recipient = formatPhoneDisplay(rawPhone) || '보호자 번호 미등록';
    var dayText = ['오늘', '어제', '이틀 전'];
    var logs = [];
    var limit = Math.min(2, REPORTS.length);
    for (var i = 0; i < limit; i++) {
      var rep = REPORTS[i];
      var mgr = getManager(rep.managerId) || MANAGERS[0];
      var meta = KAKAO_META[i] || KAKAO_META[0];
      var pKeys = kakaoPhotoKeys(rep);
      var pLabels = pKeys.map(function (k) { return CARE_PHOTOS[k] ? CARE_PHOTOS[k].label : ''; }).filter(function (x) { return !!x; }).join(' · ');
      var base = {
        elder: '김○○ 어르신', guardian: '이○○ 보호자', recipient: recipient, managerName: mgr.name
      };
      logs.push({
        id: 'rep' + i + '-report', kind: 'report', title: '돌봄 완료 리포트 알림톡',
        when: dayText[i] + ' ' + meta.reportTime,
        message: '돌봄이 끝나 안심 리포트가 도착했어요 · ' + rep.status,
        elder: base.elder, guardian: base.guardian, recipient: base.recipient
      });
      logs.push({
        id: 'rep' + i + '-photo', kind: 'photo', title: '현장 사진 ' + pKeys.length + '장 알림톡',
        when: dayText[i] + ' ' + meta.doneTime,
        message: (pLabels || '돌봄 현장') + ' 사진 ' + pKeys.length + '장을 함께 보냈어요',
        photos: pKeys, elder: base.elder, guardian: base.guardian, recipient: base.recipient
      });
      logs.push({
        id: 'rep' + i + '-start', kind: 'start', title: '방문 시작 알림톡',
        when: dayText[i] + ' ' + meta.startTime,
        message: mgr.name + ' 매니저님이 ' + meta.service + ' 돌봄을 시작했어요',
        elder: base.elder, guardian: base.guardian, recipient: base.recipient
      });
    }
    return logs;
  }
  function renderAdminKakao() {
    var sumEl = document.getElementById('adminKakaoSummary');
    var listEl = document.getElementById('adminKakaoLogs');
    if (!listEl) return;
    var logs = adminKakaoLogs();
    var resentCount = 0;
    logs.forEach(function (l) { if (getAdminKkResend(l.id)) resentCount++; });
    var cnt = { start: 0, photo: 0, report: 0 };
    logs.forEach(function (l) { cnt[l.kind]++; });
    if (sumEl) {
      sumEl.innerHTML = '<div class="admin-kakao-summary">' +
        '<p class="admin-kk-kicker">카카오 비즈니스 채널 알림톡</p>' +
        '<h2>최근 돌봄 알림톡 <strong>' + logs.length + '건</strong> 모두 발송 완료됐어요</h2>' +
        '<div class="admin-kk-stats">' +
          '<span class="admin-kk-stat">발송 완료 <strong>' + logs.length + '건</strong></span>' +
          '<span class="admin-kk-stat">방문 시작 <strong>' + cnt.start + '건</strong></span>' +
          '<span class="admin-kk-stat">현장 사진 <strong>' + cnt.photo + '건</strong></span>' +
          '<span class="admin-kk-stat">완료 리포트 <strong>' + cnt.report + '건</strong></span>' +
          '<span class="admin-kk-stat">재발송 <strong>' + resentCount + '건</strong></span>' +
        '</div>' +
        '<p class="admin-lead" style="margin-top:10px">실제 서비스에서는 카카오 비즈니스 채널 알림톡 API로 자동 발송돼요. 여기서는 시연용으로 재발송 기록을 남겨요.</p>' +
      '</div>';
    }
    listEl.innerHTML = logs.map(function (l) {
      var rs = getAdminKkResend(l.id);
      var icHtml;
      if (l.kind === 'photo' && l.photos && l.photos.length) {
        icHtml = '<span class="admin-kk-ic admin-kk-ic--photos" aria-hidden="true">' + l.photos.slice(0, 2).map(function (k) {
          var p = CARE_PHOTOS[k];
          return p ? '<img src="' + p.src + '" alt="">' : '';
        }).join('') + '</span>';
      } else {
        var gName = l.kind === 'report' ? 'check-circle' : 'bell';
        icHtml = '<span class="admin-kk-ic" aria-hidden="true"><svg class="glyph" aria-hidden="true"><use href="#glyph-' + gName + '"></use></svg></span>';
      }
      return '<article class="admin-kk-card" data-kk-id="' + esc(l.id) + '">' +
        '<div class="admin-kk-top">' + icHtml +
          '<div class="admin-kk-main">' +
            '<div class="admin-kk-title-row"><h3>' + esc(l.title) + '</h3><span class="admin-kk-status">발송 완료</span></div>' +
            '<p class="admin-kk-msg">' + esc(l.message) + '</p>' +
            '<p class="admin-kk-meta">' + esc(l.elder) + ' · ' + esc(l.guardian) + ' · ' + esc(l.recipient) + ' · ' + esc(l.when) + '</p>' +
          '</div>' +
        '</div>' +
        (rs ? '<p class="admin-kk-resend-info">재발송 ' + rs.count + '회 · 마지막 ' + esc(rs.at || '') + '</p>' : '') +
        '<button type="button" class="btn-soft admin-kk-resend-btn" data-admin-kk-resend="' + esc(l.id) + '"><svg class="glyph gf-16" aria-hidden="true"><use href="#glyph-repeat"></use></svg>알림톡 수동 재발송</button>' +
      '</article>';
    }).join('');
  }
  function adminResendKakao(id) {
    var logs = adminKakaoLogs();
    var hit = null;
    for (var i = 0; i < logs.length; i++) if (logs[i].id === id) hit = logs[i];
    if (!hit) return;
    var prev = getAdminKkResend(id);
    var next = { count: (prev ? prev.count : 0) + 1, at: nowStamp() };
    lsSet(adminKkResendKey(id), JSON.stringify(next));
    renderAdminKakao();
    toast(hit.title + '을 다시 보냈어요 (시연용)');
  }

  /* ---------- 관리자 콘솔 열기 · 닫기 · 탭 ---------- */
  function renderAdminTab() {
    if (adminTab === 'assign') renderAdminAssign();
    else if (adminTab === 'crm') renderAdminCrm();
    else if (adminTab === 'kakao') renderAdminKakao();
  }
  function setAdminTab(tab) {
    if (ADMIN_TABS.indexOf(tab) === -1) tab = 'assign';
    adminTab = tab;
    var tabs = document.querySelectorAll('[data-admin-tab]');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].dataset.adminTab === tab;
      tabs[i].classList.toggle('is-active', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    var panels = document.querySelectorAll('[data-admin-panel]');
    for (var j = 0; j < panels.length; j++) {
      var onP = panels[j].dataset.adminPanel === tab;
      panels[j].hidden = !onP;
      panels[j].classList.toggle('is-active', onP);
    }
    renderAdminTab();
  }
  function openAdminConsole(tab) {
    var root = document.getElementById('adminConsole');
    if (!root) return;
    if (adminOpen) { if (tab) setAdminTab(tab); return; }
    adminOpen = true;
    adminLastFocus = document.activeElement;
    ensureAdminCrmSeeded();
    root.hidden = false;
    document.body.classList.add('admin-open');
    root.scrollTop = 0;
    setAdminTab(tab || adminTab || 'assign');
    var closeBtn = document.getElementById('adminCloseBtn');
    if (closeBtn) { try { closeBtn.focus({ preventScroll: true }); } catch (e) { closeBtn.focus(); } }
  }
  function closeAdminConsole() {
    var root = document.getElementById('adminConsole');
    if (!root || !adminOpen) return;
    adminOpen = false;
    root.hidden = true;
    document.body.classList.remove('admin-open');
    renderApps();
    syncMemoFields();
    try { renderReportTimeline(); } catch (e) {}
    if (adminLastFocus && document.contains(adminLastFocus) && adminLastFocus.focus) {
      try { adminLastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function adminCrmAddFromInput() {
    var input = document.getElementById('adminCrmNbInput');
    var text = input ? input.value.trim() : '';
    if (!text) { toast('기억할 내용을 적어주세요'); if (input) input.focus(); return; }
    var res = crmAddItem(adminCrmElder, adminCrmCat, text);
    if (res && res.dup) { toast('이미 수첩에 기억하고 있어요'); if (input) input.value = ''; return; }
    if (crmIsReal(adminCrmElder)) syncGuardianAfterCrm();
    renderAdminCrm();
    toast('케어 수첩에 기억했어요');
    var nextInput = document.getElementById('adminCrmNbInput');
    if (nextInput) { try { nextInput.focus({ preventScroll: true }); } catch (e) {} }
  }
  function adminCrmAddMemoFromInput() {
    var input = document.getElementById('adminCrmMemoInput');
    var text = input ? input.value.trim() : '';
    if (!text) { toast('전달할 내용을 적어주세요'); if (input) input.focus(); return; }
    crmAddMemo(adminCrmElder, text);
    if (crmIsReal(adminCrmElder)) syncGuardianAfterCrm();
    renderAdminCrm();
    toast('관리자 인수인계 메모를 저장했어요');
    var nextMemo = document.getElementById('adminCrmMemoInput');
    if (nextMemo) { try { nextMemo.focus({ preventScroll: true }); } catch (e) {} }
  }
  function adminCrmSaveBasicFromInputs() {
    var hospitalEl = document.getElementById('adminCrmHospital');
    var notesEl = document.getElementById('adminCrmNotes');
    var hospital = hospitalEl ? hospitalEl.value.trim() : '';
    var notes = notesEl ? notesEl.value.trim() : '';
    crmSaveBasic(adminCrmElder, hospital, notes);
    renderAdminCrm();
    toast('기본 메모를 저장했어요');
  }

  function bindAdminEvents() {
    var root = document.getElementById('adminConsole');
    if (!root) return;
    document.addEventListener('click', function (e) {
      var opener = e.target.closest && e.target.closest('[data-open-admin]');
      if (opener) { e.preventDefault(); openAdminConsole(); }
    });
    root.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#adminCloseBtn')) { closeAdminConsole(); return; }
      var tabBtn = t.closest('[data-admin-tab]');
      if (tabBtn) { setAdminTab(tabBtn.dataset.adminTab); return; }
      if (t.closest('[data-admin-go-apps]')) {
        closeAdminConsole();
        switchTab('apps');
        return;
      }
      var statusBtn = t.closest('[data-admin-status]');
      if (statusBtn) {
        var uidS = statusBtn.dataset.appUid;
        var nextS = statusBtn.dataset.adminStatus;
        var updatedS = updateAdminApp(uidS, { adminStatus: nextS });
        if (updatedS) {
          renderAdminAssign();
          toast('진행 상태를 "' + nextS + '"로 바꿨어요');
        }
        return;
      }
      var elderBtn = t.closest('[data-admin-elder]');
      if (elderBtn) {
        adminCrmElder = elderBtn.dataset.adminElder;
        renderAdminCrm();
        if (window.innerWidth < 900) {
          var detail = document.getElementById('adminCrmDetail');
          if (detail) {
            try { detail.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' }); } catch (err) { detail.scrollIntoView(); }
          }
        }
        return;
      }
      var catBtn = t.closest('[data-crm-cat]');
      if (catBtn) {
        adminCrmCat = nbCat(catBtn.dataset.crmCat).id;
        var cats = root.querySelectorAll('[data-crm-cat]');
        for (var ci = 0; ci < cats.length; ci++) {
          var onC = cats[ci].dataset.crmCat === adminCrmCat;
          cats[ci].classList.toggle('is-selected', onC);
          cats[ci].setAttribute('aria-checked', onC ? 'true' : 'false');
        }
        return;
      }
      if (t.closest('[data-crm-nb-add]')) { adminCrmAddFromInput(); return; }
      var nbDel = t.closest('[data-crm-nb-del]');
      if (nbDel) {
        lsRemove(nbDel.dataset.crmNbDel);
        if (crmIsReal(adminCrmElder)) syncGuardianAfterCrm();
        renderAdminCrm();
        toast('수첩에서 지웠어요');
        return;
      }
      if (t.closest('[data-admin-pin-toggle]')) {
        var prev = crmGetPin(adminCrmElder);
        crmSetPin(adminCrmElder, !prev);
        if (crmIsReal(adminCrmElder)) syncGuardianAfterCrm();
        renderAdminCrm();
        toast(!prev ? '중요 인수인계를 고정했어요' : '중요 인수인계 고정을 풀었어요');
        return;
      }
      if (t.closest('[data-crm-memo-add]')) { adminCrmAddMemoFromInput(); return; }
      var memoDel = t.closest('[data-crm-memo-del]');
      if (memoDel) {
        lsRemove(memoDel.dataset.crmMemoDel);
        if (crmIsReal(adminCrmElder)) syncGuardianAfterCrm();
        renderAdminCrm();
        toast('인수인계 메모를 삭제했어요');
        return;
      }
      if (t.closest('[data-admin-basic-save]')) { adminCrmSaveBasicFromInputs(); return; }
      var kkBtn = t.closest('[data-admin-kk-resend]');
      if (kkBtn) { adminResendKakao(kkBtn.dataset.adminKkResend); return; }
    });
    root.addEventListener('change', function (e) {
      var sel = e.target && e.target.closest ? e.target.closest('[data-admin-manager]') : null;
      if (!sel) return;
      var uid = sel.dataset.adminManager;
      var mgr = getManager(sel.value);
      if (!mgr) return;
      var cur = adminFindAppByUid(uid);
      if (!cur) return;
      var patch = { managerId: mgr.id, managerName: mgr.name };
      var autoConfirm = adminStatusOf(cur) === '배정 대기';
      if (autoConfirm) patch.adminStatus = '매니저 확정';
      updateAdminApp(uid, patch);
      renderAdminAssign();
      toast(mgr.name + ' 매니저로 ' + (autoConfirm ? '확정했어요' : '변경했어요'));
    });
    root.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      if (e.target && e.target.id === 'adminCrmNbInput') { e.preventDefault(); adminCrmAddFromInput(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && adminOpen && !sheetStack.length) { e.preventDefault(); closeAdminConsole(); }
    });
  }

  /* ============================================================
     초기화
  ============================================================ */
  function init() {
    htmlEl.classList.add('js-ready');
    initFallbackGlyphs();

    var savedRegion = lsGet('dahome_region');
    region = normalizeRegion(savedRegion) || DEFAULT_REGION;
    renderRegion();

    ensureNotebookSeeded();

    renderReviews();
    renderManagers();
    renderReport();
    renderNotebook();
    setNotebookMode(ssGet('dahome_nb_mode') || 'notebook');
    syncMemoFields();
    syncKakaoSettings();
    renderKakaoPreview();
    renderApps();
    renderBadges();

    var savedTab = ssGet('dahome_tab');
    switchTab(TABS.indexOf(savedTab) !== -1 ? savedTab : 'home', { silent: true });

    // 초기 활성 탭이 홈이 아니면 홈의 reveal 을 미리 처리하지 않고 observer 가 맡는다
    bindEvents();
    bindAdminEvents();
    initReveal();
    initCounters();
    initParallax();
    // Android 뒤로가기는 현재 열린 화면부터 한 단계씩 닫는다.
    window.dahomeBack = function () {
      var viewer = document.getElementById('photoViewer');
      if (viewer && !viewer.hidden) closePhotoViewer();
      else if (sheetStack.length) sheetStack[sheetStack.length - 1].close();
      else if (adminOpen) closeAdminConsole();
      else if (activeTab !== 'home') switchTab('home');
      else return false;
      return true;
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
