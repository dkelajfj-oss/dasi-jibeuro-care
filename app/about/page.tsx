import type { Metadata } from "next";
import CareStory from "../CareStory";

export const metadata: Metadata = {
  title: "돌봄 이야기 · 다시, 집으로",
  description: "퇴원 후 30일 돌봄 과정, 천안 돌봄 현장 이야기와 이용 안내입니다.",
};

export default function AboutPage() {
  return <main lang="ko" className="bg-[#faf6ef] text-[#30261f]" style={{wordBreak:"keep-all"}}>
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e7d8c7] px-5 py-5 md:px-[8vw]">
      <a href="/" className="text-xl font-bold">다시, 집으로</a>
      <a href="/#intro" className="inline-flex min-h-11 items-center underline underline-offset-4">홈으로 돌아가기 ↗</a>
    </header>
    <nav aria-label="돌봄 안내" className="flex flex-wrap gap-x-6 gap-y-2 px-5 pt-6 text-sm font-bold md:px-[8vw]">
      <a href="#process" className="py-3">돌봄 과정</a>
      <a href="#field" className="py-3">천안 돌봄 현장</a>
      <a href="#faq" className="py-3">자주 묻는 질문</a>
    </nav>
    <CareStory/>
    <footer className="flex flex-wrap justify-between gap-5 bg-[#30261f] px-5 py-8 text-white md:px-[8vw]">
      <a href="/#care" className="py-3">30일 돌봄 계획으로 돌아가기</a>
      <a href="/#consult" className="border border-white px-5 py-3 font-bold">상담 신청하기 →</a>
    </footer>
  </main>;
}
