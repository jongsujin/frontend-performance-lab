import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { LearningHeader } from "../../../features/learning/LearningHeader";
import { StatePractice } from "../../../features/learning/state-practice/StatePractice";
import { CodeWindow } from "../../../features/code/CodeWindow";

export const metadata = { title: "상태 스냅샷과 업데이트 대기열 | Frontend Performance Lab" };
// Fixed repository path, read from the same source compiled into this build.
const source = readFileSync(join(process.cwd(), "src/features/learning/state-practice/updates.ts"), "utf8");
// Extract the actual three calls; fail the build if the displayed contract drifts.
function calls(name: string) {
  const body = source.match(new RegExp(`export function ${name}\\([^\\n]+\\) \\{([\\s\\S]*?)\\n\\}`))?.[1];
  const lines = body?.trim().split("\n").map((line) => line.trim());
  if (!lines || lines.length !== 3 || lines.some((line) => !line.startsWith("setCount("))) throw new Error(`Invalid practice source: ${name}`);
  return lines.join("\n");
}
const sources = { replace: calls("replaceThree"), updater: calls("updateThree") };
export default function ReactStatePage() {
  return <main id="main"><LearningHeader />
    <nav className="breadcrumbs" aria-label="현재 위치"><Link href="/#categories-title">주제별 학습</Link><span>/</span><Link href="/topics/react">React</Link><span>/</span><span aria-current="page">상태 스냅샷</span></nav>
    <section className="lesson-introduction"><p className="eyebrow">동작 실습 · REACT</p><h1>+3 버튼을 눌렀는데 왜 수량은 1만 늘어날까요?</h1><p className="lead">setCount를 똑같이 세 번 호출했는데 수량은 왜 다를까요? 두 장바구니 버튼을 직접 눌러 비교해 보세요.</p></section>
    <p className="learning-prerequisite">미리 알면 좋아요 · JavaScript 함수와 React useState의 기본 사용법</p>
    <StatePractice sources={sources} />
    <details className="practice-more"><summary>더 알아보기 · React가 상태 업데이트를 모아 처리하는 방식 (배칭)</summary><p>React는 이벤트 핸들러가 끝난 뒤 예약된 업데이트를 한꺼번에 처리합니다(배칭, Batching). 다음 화면 구조를 계산하는 렌더(Render) 단계와 실제 DOM에 반영하는 커밋(Commit) 단계도 분리되어 있습니다.</p><p>업데이터 함수는 이전 상태를 받아 다음 상태만 계산하는 순수 함수여야 합니다. 개발 모드(Strict Mode)에서는 순수성을 검증하기 위해 두 번 호출될 수 있으므로, 그 안에서 네트워크 통신을 하거나 외부 상태를 직접 바꾸지 마세요.</p><p>이 실습은 별도 실행 기록을 저장하지 않으며 새로고침하면 초기화됩니다.</p></details>
    <details className="experiment-source"><summary>실제로 실행하는 코드 보기</summary><p>위 버튼이 실제로 호출하는 replaceThree, updateThree 함수의 원본 코드입니다.</p><CodeWindow filename="updates.ts" source={source} testId="state-practice-source" /></details>
    <aside className="practice-references"><h2>공식 문서로 더 알아보기</h2><a href="https://ko.react.dev/learn/state-as-a-snapshot">React · 스냅샷으로서의 State ↗</a><a href="https://ko.react.dev/learn/queueing-a-series-of-state-updates">React · state 업데이트 큐 ↗</a></aside>
    <footer><Link href="/topics/react">← React 주제로 돌아가기</Link><span>개념 이해 → 상황과 예상 → 실행과 관찰</span></footer>
  </main>;
}
