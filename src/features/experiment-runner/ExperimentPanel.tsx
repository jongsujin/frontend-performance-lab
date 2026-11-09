"use client";
import type { ComponentProps } from "react";
import { ExecutionControls } from "./ExecutionControls";

export function ExperimentPanel(props: ComponentProps<typeof ExecutionControls>) {
  return <section aria-label="실험과 해석"><ExecutionControls {...props} />{!props.lesson && <details className="hypothesis"><summary>왜 이 네 가지 실행 방식을 비교하나요?</summary><p>Promise 반응 콜백도 메인 스레드에서 실행되어 긴 계산 동안 입력을 지연시킬 수 있습니다. Worker는 별도 스레드에서 계산하지만 데이터 전달 비용이 필요합니다. 전체 완료 시간과 입력 응답성을 따로 관찰하세요.</p></details>}</section>;
}
