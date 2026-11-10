import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { LearningHeader } from "../../../features/learning/LearningHeader";
import { StatePractice } from "../../../features/learning/state-practice/StatePractice";
import { CodeWindow } from "../../../features/code/CodeWindow";

export const metadata = { title: "상태 스냅샷과 업데이트 대기열 | Frontend Performance Lab" };
// Fixed repository path, read from the same source compiled into this build.
const source = readFileSync(join(process.cwd(), "src/features/learning/state-practice/updates.ts"), "utf8");
export default function ReactStatePage() {
  return <main id="main"><LearningHeader />
    <nav className="breadcrumbs" aria-label="현재 위치"><Link href="/">CS 주제</Link><span>/</span><Link href="/topics/react">React 상태와 렌더링</Link><span>/</span><span aria-current="page">상태 스냅샷</span></nav>
    <section className="lesson-introduction"><p className="eyebrow">작은 동작 실습 · REACT</p><h1>장바구니 +3 버튼이 왜 하나만 더할까요?</h1><p className="lead">상태 스냅샷과 업데이트 대기열을 실제 React 버튼으로 비교합니다. 시간이나 성능을 측정하는 벤치마크가 아니며 실행 이력에 저장하지 않습니다.</p></section>
    <StatePractice />
    <details className="experiment-source"><summary>실제로 실행하는 코드 보기</summary><p>각 버튼은 아래 파일의 replaceThree 또는 updateThree를 호출합니다. 이 빌드의 실행 소스를 그대로 읽어 표시합니다.</p><CodeWindow filename="updates.ts" source={source} testId="state-practice-source" /></details>
    <aside className="practice-references"><h2>공식 문서로 더 알아보기</h2><a href="https://react.dev/learn/state-as-a-snapshot">React · State as a Snapshot ↗</a><a href="https://react.dev/learn/queueing-a-series-of-state-updates">React · Queueing a Series of State Updates ↗</a></aside>
    <footer><Link href="/topics/react">← React 소주제</Link><span>개념 → 상황 → 실행 → 설명과 재도전</span></footer>
  </main>;
}
