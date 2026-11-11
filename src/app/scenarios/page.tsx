import Link from "next/link";
import type { Metadata } from "next";
import { getScenario, scenarioGroups } from "../../content/knowledge/catalog";
import { LearningHeader } from "../../features/learning/LearningHeader";

export const metadata: Metadata = { title: "프론트엔드 상황별 판단 | Frontend Performance Lab" };
export default function ScenariosPage() {
  return <main id="main"><LearningHeader /><section className="study-intro"><p className="eyebrow">상황 판단 · 실전 서비스 설계</p><h1>이 상황이라면 어떻게 설계할까요?</h1><p className="lead">요구사항과 제약 조건을 읽고 선택지를 고른 뒤, 각 선택의 판단 근거와 트레이드오프를 비교해 보세요.</p><p className="muted">실무 상황을 바탕으로 구성한 설계 연습 시나리오입니다. 요구사항에 따라 다른 선택도 가능하며, 직접 코드를 실행해 볼 수 있는 주제는 실습 링크를 함께 안내합니다.</p></section>
    <nav className="scenario-topic-nav" aria-label="서비스 설계 주제">{scenarioGroups.map((group) => <Link href={`#${group.id}`} key={group.id}>{group.title} ↓</Link>)}</nav>
    {scenarioGroups.map((group) => <section className="scenario-topic" aria-labelledby={group.id} key={group.id}><div className="section-heading"><div><h2 id={group.id}>{group.title}</h2><p className="muted">{group.description}</p></div></div><div className="knowledge-list">{group.scenarioIds.map((id) => {
      const scenario = getScenario(id)!;
      return <article key={id}><p className="eyebrow">설계 시나리오 · {scenario.decisions.length}개 질문</p><h3><Link href={`/scenarios/${id}`}>{scenario.title} →</Link></h3><p>{scenario.summary}</p>{id === "ticketing-requests" && <Link className="scenario-practice-link" href="/practice/ticketing-requests">요청 경쟁 직접 실험 →</Link>}{id === "chatbot-stream" && <p className="muted">스트리밍 파싱·대화 전환·중단 처리를 다루는 설계 시나리오입니다.</p>}{id === "booking-boundaries" && <p className="muted">인증·캐시 분리·멱등성 재시도와 결제 확정을 다루는 설계 시나리오입니다.</p>}</article>;
    })}</div></section>)}<p className="study-return"><Link href="/notes">개념과 질문 전체 보기 →</Link></p></main>;
}
