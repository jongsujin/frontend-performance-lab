import Link from "next/link";
import { practices } from "../../../content/learning/practices";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { categoryTitle, concepts, experimentsForConcept, getConcept, questionsForConcept, scenariosForConcept } from "../../../content/knowledge/catalog";
import { LearningHeader } from "../../../features/learning/LearningHeader";
import { CodeWindow } from "../../../features/code/CodeWindow";
import { StudyReferences } from "../../../features/knowledge/StudyReferences";

export const dynamicParams = false;
export function generateStaticParams() { return concepts.map(({ id }) => ({ concept: id })); }
type Props = { params: Promise<{ concept: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: `${getConcept((await params).concept)?.title ?? "개념 노트"} | Frontend Performance Lab` }; }
export default async function ConceptPage({ params }: Props) {
  const note = getConcept((await params).concept); if (!note) notFound();
  const questions = questionsForConcept(note.id), scenarios = scenariosForConcept(note.id), experiments = experimentsForConcept(note.id);
  const relatedPractices = practices.filter((practice) => practice.relatedConceptIds.some((id) => id === note.id));
  const extension = ({ typescript: "ts", javascript: "js", tsx: "tsx", jsx: "jsx", css: "css", html: "html" } as Record<string, string>)[note.example.language.toLowerCase()] ?? "txt";
  return <main id="main"><LearningHeader /><article className="study-article"><nav className="breadcrumbs" aria-label="현재 위치"><Link href="/notes">개념 노트</Link><span>/</span><span>{categoryTitle(note.categoryId)}</span></nav><section className="study-intro"><p className="eyebrow">{categoryTitle(note.categoryId)}</p><h1>{note.title}</h1><p className="lead">{note.summary}</p></section>
    <section className="study-section"><h2>왜 필요한가요?</h2><p>{note.why}</p></section>
    <section className="study-section"><h2>어떻게 동작하나요?</h2>{note.explanation.map((text, index) => <p key={index}>{text}</p>)}</section>
    <section className="study-section"><h2>작은 예제로 연결하기</h2><p className="muted">동작을 설명하는 읽기 전용 예제입니다.</p><CodeWindow filename={`example.${extension}`} source={note.example.code} language={note.example.language} /><p>{note.example.explanation}</p></section>
    {!!relatedPractices.length && <section className="study-section study-connections" aria-label="직접 실행해 보기"><h2>직접 실행해 보기</h2>{relatedPractices.map((practice) => <div key={practice.id}><Link href={practice.path}>{practice.title} · 동작 실습 →</Link><p className="muted">{practice.goal} 읽기 전용 예제와 연결된 별도 실습 화면에서 실제 버튼을 누릅니다.</p></div>)}</section>}
    <section className="study-section"><h2>헷갈리기 쉬운 경계</h2><ul>{note.pitfalls.map((text) => <li key={text}>{text}</li>)}</ul></section>
    <section className="study-section"><h2>내 말로 설명해 보기</h2><p className="study-self-check">{note.checkQuestion}</p></section>
    {!!scenarios.length && <section className="study-section study-connections"><h2>상황에서 판단해 보기</h2>{scenarios.map((scenario) => <div key={scenario.id}><Link href={`/scenarios/${scenario.id}`}>{scenario.title} →</Link><p className="muted">{scenario.summary}</p></div>)}</section>}
    {!!experiments.length && <section className="study-section study-connections"><h2>실행과 측정으로 확인하기</h2>{experiments.map((experiment) => <div key={experiment.href}><Link href={experiment.href}>{experiment.label} →</Link><p className="muted">{experiment.reason}</p></div>)}</section>}
    {!!note.relatedConceptIds.length && <section className="study-section study-connections"><h2>함께 읽을 개념</h2>{note.relatedConceptIds.map((id) => <Link key={id} href={`/notes/${id}`}>{getConcept(id)!.title} →</Link>)}</section>}
    <section className="study-section study-connections"><h2>이 노트와 연결된 질문 {questions.length}개</h2>{questions.slice(0, 8).map((question) => <Link key={question.id} href={`/questions/${question.id}`}>{question.sourceNumber}. {question.title} →</Link>)}{questions.length > 8 && <details><summary>질문 {questions.length - 8}개 더 보기</summary>{questions.slice(8).map((question) => <Link key={question.id} href={`/questions/${question.id}`}>{question.sourceNumber}. {question.title} →</Link>)}</details>}{!questions.length && <p className="muted">상황을 더 깊게 이해하기 위해 추가한 심화 개념입니다.</p>}</section>
    <StudyReferences references={note.references} /><p className="study-return"><Link href="/notes">← 모든 개념과 질문</Link></p>
  </article></main>;
}
