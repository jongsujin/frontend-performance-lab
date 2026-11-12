import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LearningSidebar } from "../features/learning/LearningSidebar";
import "./globals.css";
import "./learning-ui.css";

export const metadata: Metadata = {
  title: "Frontend Performance Lab",
  description: "같은 데이터, 다른 실행 전략. 브라우저 성능을 재현하고 근거로 이해하는 실험실.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko" data-theme="dark" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: `(function(){var theme="dark";try{if(localStorage.getItem("performance-lab-theme")==="light")theme="light"}catch{}document.documentElement.dataset.theme=theme})()` }} /></head>
      <body>
        <a className="skip-link" href="#main">본문으로 건너뛰기</a>
        <LearningSidebar />
        <div className="app-content">{children}</div>
      </body>
    </html>
  );
}
