"use client";
import type { ComponentProps } from "react";
import { ExecutionControls } from "./ExecutionControls";

export function ExperimentPanel(props: ComponentProps<typeof ExecutionControls>) {
  return <section aria-label="실험과 해석"><div className="hypothesis"><h2>Promise는 계산을 다른 스레드로 옮길까요?</h2><p>가설: Promise 반응 콜백도 메인 스레드에서 실행되어 긴 계산 동안 입력을 지연시킬 수 있습니다. Worker는 별도 스레드에서 계산하지만 데이터 전달 비용이 필요합니다. 전체 완료 시간과 입력 응답성을 따로 관찰하세요.</p></div><ExecutionControls {...props} /></section>;
}
