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
  return <main id="main"><LearningHeader /><article className="study-article"><nav className="breadcrumbs" aria-label="현재 위치"><Link href="/scenarios">상황 풀기</Link><span>/</span><span>{scenario.role}</span></nav><section className="study-intro"><p className="eyebrow">{scenario.role}</p><h1>{scenario.title}</h1><p className="lead">{scenario.summary}</p></section><section className="study-section"><h2>지금 맡은 상황</h2><p>{scenario.context}</p><h3>판단할 때 지켜야 할 조건</h3><ul>{scenario.constraints.map((text) => <li key={text}>{text}</li>)}</ul><p className="muted">각 선택의 예상 결과를 설명하는 학습용 시나리오입니다. 실제 코드를 실행하는 실험은 해설의 별도 링크로 연결합니다.</p></section><ScenarioRunner scenario={scenario} conceptTitles={Object.fromEntries(concepts.map((note) => [note.id, note.title]))} /><StudyReferences references={scenario.references} /><p className="study-return"><Link href="/scenarios">← 다른 상황도 생각해 보기</Link></p></article></main>;
}
