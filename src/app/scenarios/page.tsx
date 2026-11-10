import Link from "next/link";
import type { Metadata } from "next";
import { scenarios } from "../../content/knowledge/catalog";
import { LearningHeader } from "../../features/learning/LearningHeader";

export const metadata: Metadata = { title: "프론트엔드 상황별 판단 | Frontend Performance Lab" };
export default function ScenariosPage() {
  return <main id="main"><LearningHeader /><section className="study-intro"><p className="eyebrow">여러 개념을 하나의 선택으로</p><h1>이 상황이라면 어떻게 할까요?</h1><p className="lead">요구사항을 읽고 선택한 뒤 결과와 비용을 살펴보세요. 정답 이름을 외우기보다 선택의 이유를 설명하는 연습입니다.</p></section><div className="knowledge-list">{scenarios.map((scenario, index) => <article key={scenario.id}><p className="eyebrow">{String(index + 1).padStart(2, "0")} · {scenario.decisions.length}개 판단 장면 · 연결 개념 {scenario.conceptIds.length}개</p><h2><Link href={`/scenarios/${scenario.id}`}>{scenario.title} →</Link></h2><p>{scenario.summary}</p></article>)}</div><p className="study-return"><Link href="/notes">개념부터 읽어보기 →</Link></p></main>;
}
