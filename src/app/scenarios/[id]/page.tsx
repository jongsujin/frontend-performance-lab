import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { concepts, getScenario, scenarios } from "../../../content/knowledge/catalog";
import { LearningHeader } from "../../../features/learning/LearningHeader";
import { ScenarioRunner } from "../../../features/knowledge/ScenarioRunner";
import { StudyReferences } from "../../../features/knowledge/StudyReferences";

export const dynamicParams = false;
export function generateStaticParams() { return scenarios.map(({ id }) => ({ id })); }
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: `${getScenario((await params).id)?.title ?? "상황 학습"} | Frontend Performance Lab` }; }
export default async function ScenarioPage({ params }: Props) {
  const scenario = getScenario((await params).id); if (!scenario) notFound();
  return <main id="main"><LearningHeader /><article className="study-article"><nav className="breadcrumbs" aria-label="현재 위치"><Link href="/scenarios">상황 판단</Link><span>/</span><span>{scenario.role}</span></nav><section className="study-intro"><p className="eyebrow">{scenario.role}</p><h1>{scenario.title}</h1><p className="lead">{scenario.summary}</p></section><section className="study-section"><h2>상황 배경</h2><p>{scenario.context}</p><h3>설계 제약 조건</h3><ul>{scenario.constraints.map((text) => <li key={text}>{text}</li>)}</ul><p className="muted">각 선택지의 예상 결과와 트레이드오프를 비교하는 설계 연습 시나리오입니다. 서비스 요구사항에 따라 다른 선택도 가능하며, 연결된 코드 실습은 아래 링크에서 바로 실행해 볼 수 있습니다.</p></section>{scenario.id === "ticketing-requests" && <aside className="scenario-direct-practice"><h2>응답 도착 순서를 직접 바꿔 볼까요?</h2><p>응답 지연 시간을 조절하며 오래된 응답 덮어쓰기, 최신 요청 확인, 요청 취소를 코드로 비교해 봅니다.</p><Link className="home-cta" href="/practice/ticketing-requests">요청 경쟁 직접 실험 →</Link></aside>}<ScenarioRunner scenario={scenario} conceptTitles={Object.fromEntries(concepts.map((note) => [note.id, note.title]))} /><StudyReferences references={scenario.references} /><p className="study-return"><Link href="/scenarios">← 다른 설계 시나리오 보기</Link></p></article></main>;
}
