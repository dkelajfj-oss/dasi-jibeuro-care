import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "다시, 집으로 | 천안 퇴원 후 30일 돌봄",
  description: "퇴원 후 첫 30일, 어르신의 일상을 천안 지역과 함께 연결합니다.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
