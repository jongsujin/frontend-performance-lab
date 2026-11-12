"use client";

import { usePathname } from "next/navigation";
import { feedbackUrl } from "./feedback-url";

export function FeedbackFooter() {
  const pathname = usePathname();
  return <footer className="feedback-footer" aria-label="학습 공간 피드백">
    <div><h2>더 나은 학습 공간을 함께 만들어주세요</h2><p>어려웠던 설명이나 개선할 점이 있으신가요? 소중한 의견을 남겨주셔서 감사합니다.</p><p className="feedback-detail">Google 설문지가 새 탭에서 열립니다. 로그인 없이 보내실 수 있으며, 현재 페이지 주소만 미리 입력됩니다.</p></div>
    <a href={feedbackUrl(pathname)} target="_blank" rel="noopener noreferrer">의견 보내기 <span aria-hidden="true">↗</span><span className="sr-only"> (새 탭)</span></a>
  </footer>;
}
