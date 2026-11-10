import type { QuizStep } from "./microtask-quiz";

export function ExecutionDiagram({ step, output }: { step: QuizStep; output: readonly string[] }) {
  return <aside className="execution-diagram" aria-label="실행 과정 개념 모형">
    <p className="eyebrow">순서를 이해하는 그림 · 개념 모형</p>
    <div className="diagram-lane"><h4>메인 스레드</h4><p>{step.current}</p></div>
    <div className="diagram-lane"><h4>Microtask 예약</h4><p data-testid="diagram-queue">{step.queued.length ? step.queued.join(" · ") : "비어 있음"}</p></div>
    <div className="diagram-lane diagram-console"><h4>콘솔 재생</h4><p data-testid="diagram-output">{output.length ? output.join(" → ") : "아직 출력 없음"}</p></div>
    <p className="diagram-note">실제 내부 큐를 측정한 그림은 아닙니다. 시간 길이는 나타내지 않습니다.</p>
  </aside>;
}
