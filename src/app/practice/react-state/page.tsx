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
    <nav className="breadcrumbs" aria-label="현재 위치"><Link href="/">CS 주제</Link><span>/</span><Link href="/topics/react">React 상태와 렌더링</Link><span>/</span><span aria-current="page">상태 스냅샷</span></nav>
    <section className="lesson-introduction"><p className="eyebrow">작은 동작 실습 · REACT</p><h1>장바구니 +3 버튼이 왜 하나만 더할까요?</h1><p className="lead">같은 코드를 세 번 실행했는데 수량은 왜 다를까요? 두 장바구니를 직접 눌러 비교해 보세요.</p></section>
    <p className="learning-prerequisite">미리 알면 좋아요 · JavaScript 함수와 React useState의 기본 사용법</p>
    <StatePractice sources={sources} />
    <details className="practice-more"><summary>더 알아보기 · React가 요청을 모아 처리하는 방법</summary><p>React는 이 버튼 함수가 끝난 뒤 모아 둔 업데이트를 처리합니다(배칭). 화면의 다음 모습을 계산하는 렌더와 변경을 화면에 반영하는 커밋은 별도 단계입니다. 위 결과는 반영된 수량이며 실행 시간이나 렌더 횟수를 측정하지 않습니다.</p><p>업데이터는 입력으로 다음 값만 계산하는 순수 함수여야 합니다. 개발 모드에서는 순수성을 확인하려고 다시 호출될 수 있으므로 그 안에서 통신하거나 다른 상태를 바꾸지 마세요.</p><p>이 실습은 실행 이력에 저장하지 않으며 새로고침하면 초기화됩니다.</p></details>
    <details className="experiment-source"><summary>실제로 실행하는 코드 보기</summary><p>각 버튼은 아래 파일의 replaceThree 또는 updateThree를 호출합니다. 이 빌드의 실행 소스를 그대로 읽어 표시합니다.</p><CodeWindow filename="updates.ts" source={source} testId="state-practice-source" /></details>
    <aside className="practice-references"><h2>공식 문서로 더 알아보기</h2><a href="https://react.dev/learn/state-as-a-snapshot">React · State as a Snapshot ↗</a><a href="https://react.dev/learn/queueing-a-series-of-state-updates">React · Queueing a Series of State Updates ↗</a></aside>
    <footer><Link href="/topics/react">← React 소주제</Link><span>개념 → 상황 → 실행 → 설명과 재도전</span></footer>
  </main>;
}
