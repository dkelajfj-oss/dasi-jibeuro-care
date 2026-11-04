"use client";

import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, useReducedMotion } from "framer-motion";

const CONTACT_URL: string = ""; // 운영 시 실제 상담 페이지의 https 주소를 입력하세요.
const photos = {
  home: "1600210492486-724fe5c67fb0", table: "1519710164239-da123dc03ef4",
  meal: "1547592166-23ac45744acd", outing: "1441974231531-c6227db76b6e", note: "1517842645767-c639042777db",
};
const image = (id: string, width = 1000) => `var(--dasi-${id},url("https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&q=85"))`;
const services = [
  { name: "식사·생활", photo: photos.meal, question: "집에 오신 첫날, 저녁은 어떻게 챙겨드릴까요?", plan: "평소 드시는 음식과 혼자 식사하시는 날을 확인하고, 반찬이나 도시락이 필요한 요일을 계획에 담습니다.", prep: "혼자 식사하시는 요일과 드시기 편한 음식을 메모하세요." },
  { name: "이동·동행", photo: photos.outing, question: "다음 외래 날, 병원까지 누가 함께 갈까요?", plan: "외래 날짜와 출발 장소를 기준으로 이동 방법을 살피고, 가족이 함께 가기 어려운 일정을 표시합니다.", prep: "다음 외래 날짜, 출발 장소, 동행 가능한 가족을 확인하세요." },
  { name: "가족 공유", photo: photos.note, question: "멀리 사는 가족에게 오늘 일과를 어떻게 전할까요?", plan: "소식을 받을 보호자와 공유할 내용을 정하고, 식사와 외출 일정의 변동 사항을 한 장에 모읍니다.", prep: "소식을 받을 가족 한 분과 가장 먼저 알고 싶은 내용을 정하세요." },
];
const timing = [
  ["아직 정해지지 않았어요","퇴원 날짜를 언제 확인할 수 있는지 병원에 물어보세요."], ["퇴원까지 이틀 이상 남았어요","예정일과 퇴원 당일 집까지 이동할 방법을 확인하세요."],
  ["오늘 또는 내일 퇴원해요","집에 도착하는 시간과 첫 식사를 함께 챙길 분을 정하세요."], ["퇴원한 지 일주일 이내예요","집에 온 뒤 가족의 도움이 가장 필요했던 순간을 적으세요."],
  ["퇴원한 지 8일 이상이에요","최근 일주일 동안 반복해서 놓친 일정을 정리하세요."],
];
const company = [
  ["아직 정해지지 않았어요","가족이 함께할 수 있는 요일과 시간을 서로 확인하세요."], ["오전","오후부터 저녁 사이 비는 시간대를 표시하세요."],
  ["오후","오전 외래나 아침 식사를 챙길 분을 정하세요."], ["저녁","낮에 챙겨야 할 점심과 외출 일정을 적으세요."], ["함께하기 어려워요","가족이 전화로 확인할 시간과 가까이서 도울 분을 정하세요."],
];
const nav = [["사업 소개","intro"],["30일 돌봄","care"],["케어플랜","plan-example"],["보호자 리포트","report"],["이용 안내","prepare"]];
const label = "mb-[10px] text-[16px] font-bold leading-none";
const heading = "mb-5 text-[28px] font-bold leading-[1.3] tracking-[-.035em] md:text-[36px]";
const rect = "inline-flex min-h-11 items-center justify-center border border-current px-5 py-2 text-sm font-bold";
const media = "bg-[#d8d4cb] bg-cover bg-center";
const styles = `
@font-face{font-family:DasiPretendard;src:url(https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/woff2/PretendardVariable.woff2) format("woff2");font-weight:100 900;font-display:swap}
#home{font-family:DasiLocal,DasiPretendard,Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;word-break:keep-all}
#home :focus-visible{outline:3px solid #cc793e;outline-offset:3px}
.d-split{display:grid;grid-template-columns:1fr 1fr;padding:180px 0}
.d-copy{padding:8vw}.d-visual{height:90vh}.d-inner{width:min(1200px,calc(100% - 40px));margin:auto}
.d-gallery{min-height:calc(28.125vw + 149px);padding:0 2vw 5vw 8vw;display:flex;gap:30px;overflow:auto;scroll-snap-type:x proximity}
.d-tile{flex:0 0 calc((100% - 220px)/4);scroll-snap-align:start}
@media(min-width:1025px){.d-inner{margin-left:max(20px,calc((100vw - 1200px)/2));margin-right:0}.d-split{grid-template-columns:50vw 1fr}#intro h2{font-size:49px}#report h2{font-size:56px}#prepare h2{font-size:51px}}
@media(max-width:1299px){.d-tile{flex-basis:calc((100% - 180px)/3)}}
@media(max-width:1024px){.d-split{grid-template-columns:1fr;gap:50px;padding:120px 20px}.d-copy{padding:0}.d-visual{height:50vh}.d-gallery{padding-left:5vw}.d-inner{width:calc(100% - 40px)}}
@media(max-width:999px){.d-tile{flex-basis:calc((100% - 180px)/2)}}
@media(max-width:767px){.d-split{padding:60px 20px}.d-gallery{padding-left:6vw;gap:20px}.d-tile{flex-basis:70%}}
@media(max-width:480px){.d-tile{flex-basis:80%}}
.d-gallery{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));overflow:visible;padding:80px 5vw;gap:28px;min-height:0}.d-tile{min-width:0}@media(max-width:1024px){.d-gallery{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:640px){.d-gallery{grid-template-columns:1fr;padding:60px 20px;gap:36px}}\n.d-type{display:block}.d-word{white-space:nowrap}
@media(prefers-reduced-motion:no-preference){
  html{scroll-behavior:smooth}
  .d-type[data-state="waiting"] .d-char{opacity:0}
  .d-english .d-char,h1 .d-char,.d-type[data-state="playing"] .d-char{
    animation:d-type-in 100ms ease-out var(--at) both
  }
  h1 .d-char{position:relative}
  h1 .d-char::after{
    content:"";position:absolute;right:-.07em;top:.13em;height:.85em;width:2px;
    background:currentColor;opacity:0;animation:d-caret 38ms step-end var(--at)
  }
  @keyframes d-type-in{from{opacity:0}to{opacity:1}}
  @keyframes d-caret{0%{opacity:.72}100%{opacity:0}}
}
@media(prefers-reduced-motion:no-preference){
h1 .d-type>span:last-child .d-word:last-child .d-char:last-child::after{animation:d-last-caret 850ms step-end 2450ms infinite}
.d-english .d-char{animation:d-type-in 100ms ease-out var(--at) both}
@keyframes d-last-caret{0%,49%{opacity:1}50%,100%{opacity:0}}
}
@media print{#home .d-char{opacity:1!important;animation:none!important}#home .d-char::after{display:none}}
`;

function typedLines(first: string, second: string, start = 0, speed = 38) {
  let elapsed = start;
  return <>
    <span className="sr-only">{first} {second}</span>
    <span className="d-type" aria-hidden="true">
      {[first, second].map((line, lineIndex) => {
        if (lineIndex) elapsed += 85;
        return <span key={line} className="block">{line.split(" ").map((word, wordIndex) => (
          <Fragment key={wordIndex}>{wordIndex > 0 && " "}<span className="d-word">{Array.from(word).map((char, i) => {
            const at = elapsed;
            elapsed += speed;
            return <span key={i} className="d-char" style={{ "--at": at + "ms" } as CSSProperties}>{char}</span>;
          })}</span></Fragment>
        ))}</span>;
      })}
    </span>
  </>;
}

export default function Page() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const scope = root.current;
    if (!scope || !("IntersectionObserver" in window)) return;
    const headings = scope.querySelectorAll<HTMLElement>("h2 .d-type");
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).dataset.state = "playing";
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    headings.forEach(el => { el.dataset.state = "waiting"; observer.observe(el); });
    return () => { observer.disconnect(); headings.forEach(el => { delete el.dataset.state; }); };
  }, []);
  const reduce = useReducedMotion();
  const [menu, setMenu] = useState(false), [tab, setTab] = useState(0);
  const [when, setWhen] = useState(0), [slot, setSlot] = useState(0);
  const [needs, setNeeds] = useState<string[]>([]), [ready, setReady] = useState(false);
  const reveal = { initial: false as const, whileInView: reduce ? {} : { y: [12,0], opacity: [0.82,1] }, viewport: { once:true, amount:0.09 }, transition: { duration:0.55 } };
  function toggle(name: string) {
    setReady(false);
    setNeeds(old => old.includes(name) ? old.filter(n => n !== name) : [...old,name]);
  }
  const [application, setApplication] = useState(false);
  return <main ref={root} id="home" lang="ko" className="overflow-x-clip bg-white text-black"><style>{styles}</style>
    <a href="#intro" className="absolute -top-20 left-3 z-50 bg-black px-5 py-3 text-white focus:top-3">본문으로 바로가기</a>
    <section className={"relative flex min-h-screen items-center overflow-hidden text-white " + media} style={{backgroundImage:`linear-gradient(#0009,#0009),${image(photos.home,1920)}`}}>
      <header className="absolute inset-x-0 top-0 z-10"><div className="flex h-[70px] items-center justify-between px-5 max-[360px]:px-3 min-[1025px]:h-[92px] min-[1025px]:px-[70px]">
        <a href="#home" className="flex items-center gap-2" aria-label="다시, 집으로 홈"><svg width="37" height="48" viewBox="0 0 37 48" fill="none" aria-hidden="true"><path d="M2 23 18.5 6 35 23M8 21v21h21V21M17 42V29h6v13" stroke="currentColor" strokeWidth="1.6"/><path d="m29 1 1.5 4L34 6.5 30.5 8 29 12l-1.5-4L24 6.5 27.5 5z" fill="currentColor"/></svg><span className="whitespace-nowrap text-[24px] font-bold leading-none tracking-[-.055em] max-[360px]:text-[20px]">다시, 집으로<small className="mt-1.5 block text-center text-[8px] tracking-[.22em]">DASI HOME CARE</small></span></a>
        <nav aria-label="주 메뉴" className="flex items-center gap-3 max-[360px]:gap-1 min-[1025px]:gap-[clamp(20px,3.4vw,48px)]">{nav.map(([name,id]) => <a key={id} href={"#"+id} className="hidden text-base font-semibold min-[1025px]:block">{name}</a>)}<a className="grid min-h-[44px] place-items-center whitespace-nowrap bg-white px-2 text-sm font-bold text-black min-[1025px]:h-[46px] min-[1025px]:w-[107px]" href="#consult">전화 상담</a><button type="button" aria-label="메뉴" aria-expanded={menu} aria-controls="small-nav" onClick={() => setMenu(!menu)} className="h-11 w-11 text-2xl min-[1025px]:hidden">{menu ? "×" : "☰"}</button></nav>
      </div>{menu && <nav id="small-nav" aria-label="모바일 메뉴" className="grid bg-white px-5 py-3 text-black shadow min-[1025px]:hidden">{nav.map(([name,id]) => <a key={id} className="py-3" href={"#"+id} onClick={() => setMenu(false)}>{name}</a>)}</nav>}</header>
      <div className="d-inner"><p className="text-[30px] font-bold leading-[1.3] tracking-[-.02em] d-english">{typedLines("30 Days of Home Care", "", 0, 35)}</p><h1 className="text-[29px] font-bold leading-[1.3] tracking-[-.04em] md:text-[4.5vw]">{typedLines("퇴원 후 첫 30일,", "다시, 집으로.", 850, 70)}</h1></div>
    </section>

    <motion.section {...reveal} id="intro" className="d-split"><div className="d-copy">
      <p className={label}>WHO WE ARE</p><h2 className={heading+" min-[1025px]:text-[49px]"}>{typedLines("퇴원 날짜는 잡혔는데,", "내일부터 누가 챙겨드릴까요?")}</h2>
      <p className="mb-6 text-[15px] leading-[1.7] md:text-lg">천안의 식사·이동·생활 돌봄을 어르신 한 분의 일정에 맞춰 연결합니다.</p>
      <ul className="space-y-3 text-[15px] leading-relaxed md:text-lg">{services.map(s => <li key={s.name}>{s.question}</li>)}</ul><a href="#care" className={rect+" mt-8"}>30일 돌봄 보기 ↓</a><a href="#consult" className={rect+" mt-3 ml-3"}>전화 문의 ↗</a><div className="mt-4"><a href="/about/" className={rect}>돌봄 이야기 자세히 →</a></div>
    </div><div className="max-[1024px]:row-start-1 min-[1025px]:pl-[8vw]"><div aria-hidden="true" className={"d-visual "+media} style={{backgroundImage:image(photos.table)}}/></div></motion.section>

    <motion.section {...reveal} id="care" className="d-gallery" aria-label="30일 돌봄 계획"><div className="d-tile">
      <p className={label}>CARE PLAN</p><h2 className="mb-5 text-[28px] font-bold leading-[1.3] tracking-[-.035em]">{typedLines("한 사람의 30일을,", "한 장의 계획으로.")}</h2><div id="plan-example" aria-live="polite"><p className="mb-2 text-sm font-bold">케어플랜 예시 · {services[tab].name}</p><p className="text-base leading-relaxed">{services[tab].plan}</p></div><a href="/about/#process" className={rect+" mt-6"}>4단계 돌봄 과정 →</a></div>
      {services.map((s,i) => <a key={s.name} id={"service-"+i} href={"/services/"+["daily-living","accompaniment","family-updates"][i]+"/"} className="d-tile group self-start text-left">
        <span aria-hidden="true" className={"block aspect-[4/5] "+media} style={{backgroundImage:i===1 ? 'url("/care/accompaniment.svg")' : image(s.photo,720)}}/><strong className={"mt-[30px] block text-2xl "+(tab===i ? "underline underline-offset-4" : "")}>{s.name}</strong><span className="mt-2 block text-base">{s.name} 계획 보기 ↗</span>{tab===i && <span className="mt-3 block text-[15px] leading-relaxed min-[1025px]:hidden"><b>케어플랜 예시</b><br/>{s.plan}</span>}</a>)}
    </motion.section>

    <motion.section {...reveal} id="report" className="d-split"><div className="min-[1025px]:pr-[8vw]"><div aria-hidden="true" className={"d-visual "+media} style={{backgroundImage:image(photos.note)}}/></div><div className="d-copy"><p className={label}>OUR SERVICE</p><h2 className={heading+" min-[1025px]:text-[56px]"}>{typedLines("누가, 어떻게 챙기는지", "먼저 보여드립니다.")}</h2>
      <p className="max-w-lg text-[15px] leading-relaxed md:text-lg">천안 노인요양·복지 현장에서 근무한 대표가 어르신과 보호자를 만나며 경험한 일상의 어려움에서 시작했습니다.</p>
      <div className="mt-9 border-y border-black/25 py-5"><p className="text-sm">작성 예시 · 가상의 하루</p><h3 className="my-3 text-xl font-bold">보호자 안심 리포트</h3><dl>{[["식사","점심 도시락 수령을 확인했어요."],["외출","목요일 외래는 가족이 동행하기로 했어요."],["가족에게","금요일 저녁을 함께할 수 있는지 알려주세요."]].map(([k,v]) => <div key={k} className="flex gap-3 py-1.5"><dt className="min-w-16 font-bold">{k}</dt><dd>{v}</dd></div>)}</dl></div><a href="/about/#field" className={rect+" mt-6"}>천안 돌봄 현장 보기 →</a></div></motion.section>

    <section id="prepare" className="grid gap-9 bg-[#f4f3ef] px-5 py-[60px] min-[1025px]:grid-cols-2 min-[1025px]:gap-[8vw] min-[1025px]:px-[8vw] min-[1025px]:py-[120px]"><div><p className={label}>CONTACT</p><h2 className={heading+" min-[1025px]:text-[51px]"}>{typedLines("우리 가족의 첫 30일,", "무엇부터 준비할까요?")}</h2><p className="leading-relaxed">지금 아는 만큼만 골라주세요.<br/>가족과 먼저 상의할 내용을 정리해 드립니다.</p><a href="/about/#faq" className={rect+" mt-6"}>이용 전 궁금한 점 →</a></div>
      <div className="space-y-5">{[{id:"timing",name:"퇴원 시점",items:timing,val:when,set:setWhen},{id:"company",name:"가족이 곁에 있을 수 있는 시간대",items:company,val:slot,set:setSlot}].map(f => <label key={f.id} htmlFor={f.id} className="block font-bold">{f.name}<select id={f.id} className="mt-2 block min-h-12 w-full border border-black/30 bg-white px-3 font-normal" value={f.val} onChange={e => {f.set(Number(e.target.value));setReady(false);}}>{f.items.map(([v],i) => <option key={v} value={i}>{v}</option>)}</select></label>)}
        <fieldset><legend className="mb-2 font-bold">도움이 필요한 항목 <small className="font-normal">복수 선택</small></legend><div className="flex flex-wrap gap-2">{services.map((s,i) => <button key={s.name} id={"need-"+i} type="button" aria-pressed={needs.includes(s.name)} onClick={() => toggle(s.name)} className={rect+(needs.includes(s.name) ? " bg-black text-white" : " bg-white")}>{s.name}</button>)}</div><p className="mt-2 text-sm">아직 모르겠다면 비워두세요.</p></fieldset>
        <button id="make-brief" type="button" className={rect+" bg-black text-white"} onClick={() => setReady(true)}>내 상담 준비표 보기 →</button><p className="text-sm">준비표는 이 화면에서만 확인하며 상담 신청이 접수되지는 않습니다.</p>
        <div aria-live="polite">{ready && <div id="brief" className="border-l-2 border-black bg-white p-5"><h3 className="mb-3 text-xl font-bold">우리 가족 상담 준비표</h3><p id="timing-tip"><b>퇴원 시점 · {timing[when][0]}</b><br/>{timing[when][1]}</p><p id="company-tip" className="my-3"><b>가족 시간 · {company[slot][0]}</b><br/>{company[slot][1]}</p><ul id="need-tips" className="list-disc space-y-1 pl-5">{needs.length ? services.filter(s => needs.includes(s.name)).map(s => <li key={s.name}>{s.prep}</li>) : <li>하루 일과를 떠올리며 혼자 챙기기 어려운 일 한 가지를 적으세요.</li>}</ul>{CONTACT_URL && <a href={CONTACT_URL} className={rect+" mt-4"}>상담 문의하기 ↗</a>}</div>}</div>
      </div></section>

    <section id="consult" className="bg-[#e9e6df] px-5 py-16 min-[1025px]:px-[8vw]">
      <div className="mx-auto max-w-3xl"><p className={label}>CONSULTATION</p>
      <h2 className={heading}>우리 가족의 돌봄, 함께 상의해요.</h2>
      <p className="mb-6 leading-relaxed">연락 가능한 시간과 도움이 필요한 항목을 알려주세요.</p>
      <a href="#consult-form" className={rect+" mb-3 w-full bg-black py-5 text-lg text-white"}>전화 상담 신청하기 →</a>
      <p className="mb-8 text-sm">전화번호는 준비 중입니다. 현재 양식은 미리보기이며 신청 내용이 전송되거나 접수되지 않습니다.</p>
      <form id="consult-form" className="grid gap-5 border border-black/20 bg-white p-6" onSubmit={e=>{e.preventDefault();setApplication(true);}}>
        <label className="font-bold">신청자 이름<input name="name" autoComplete="name" required maxLength={30} className="mt-2 block min-h-12 w-full border border-black/30 px-3 font-normal" onChange={()=>setApplication(false)}/></label>
        <label className="font-bold">연락처<input name="phone" type="tel" autoComplete="tel" required pattern="[0-9+() -]{9,20}" placeholder="010-0000-0000" className="mt-2 block min-h-12 w-full border border-black/30 px-3 font-normal" onChange={()=>setApplication(false)}/></label>
        <label className="font-bold">연락 가능한 시간<select name="contactTime" className="mt-2 block min-h-12 w-full border border-black/30 bg-white px-3 font-normal"><option>시간 무관</option><option>오전 9시~12시</option><option>오후 12시~6시</option><option>저녁 6시 이후</option></select></label>
        <fieldset><legend className="mb-2 font-bold">상담 희망 항목</legend><div className="flex flex-wrap gap-4">{services.map(s=><label key={s.name} className="flex min-h-11 items-center gap-2"><input type="checkbox" name="service" value={s.name}/>{s.name}</label>)}</div></fieldset>
        <button type="submit" className={rect+" min-h-14 bg-black text-base text-white"}>상담 신청 내용 확인 →</button>
        <div role="status">{application && <p className="border-l-2 border-black bg-[#f4f3ef] p-4">입력 내용을 확인했습니다. 현재는 신청 양식 미리보기로, 상담 신청이 접수되지 않았습니다. 정식 접수는 연락처 연결 후 이용할 수 있습니다.</p>}</div>
      </form></div>
    </section>
    <footer className="flex flex-wrap justify-between gap-2 bg-[#191919] px-[8vw] py-9 text-sm text-white"><strong>다시, 집으로</strong><span>천안 · 퇴원 후 30일 생활 돌봄</span></footer>
  </main>;
}