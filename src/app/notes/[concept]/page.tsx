import Link from "next/link";
import { readingGuides } from "../../../content/knowledge/reading-guides";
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
  const guide = readingGuides[note.id];
  const basics = guide?.basics ?? note.explanation.length;
  const connections = <section className="study-section study-connections study-practice-links" aria-label="직접 실행해 보기"><h2>이 개념으로 실습하기</h2>{relatedPractices.map((practice) => <div key={practice.id}><Link href={practice.path}>{practice.title} · 동작 실습 →</Link><p>{practice.goal}</p></div>)}{experiments.map((experiment) => <div key={experiment.href}><Link href={experiment.href}>{experiment.label} →</Link><p>{experiment.reason}</p></div>)}</section>;
  const extension = ({ typescript: "ts", javascript: "js", tsx: "tsx", jsx: "jsx", css: "css", html: "html" } as Record<string, string>)[note.example.language.toLowerCase()] ?? "txt";
  return <main id="main"><LearningHeader /><article className="study-article"><nav className="breadcrumbs" aria-label="현재 위치"><Link href="/notes">개념 노트</Link><span>/</span><span>{categoryTitle(note.categoryId)}</span></nav><section className="study-intro"><p className="eyebrow">{categoryTitle(note.categoryId)}</p><h1>{note.title}</h1><p className="lead">{note.summary}</p></section>
    {guide && <p className="learning-prerequisite">미리 알면 좋아요 · {guide.prerequisite}</p>}
    <section className="study-section"><h2>이럴 때 필요해요</h2><p>{note.why}</p></section>
    <section className="study-section"><h2>어떻게 동작하나요?</h2>{note.explanation.slice(0, basics).map((text, index) => <div className="study-reading-step" key={index}>{guide && <h3>{guide.headings[index]}</h3>}<p>{text}</p></div>)}</section>
    <section className="study-section"><h2>작은 예제로 연결하기</h2><p className="muted">동작을 설명하는 읽기 전용 예제입니다.</p><CodeWindow filename={`example.${extension}`} source={note.example.code} language={note.example.language} /><p>{note.example.explanation}</p></section>
    {(!!relatedPractices.length || !!experiments.length) && connections}
    {guide && note.explanation.length > basics && <details className="study-section study-more"><summary>더 알아보기 · {note.id === "react-state-snapshot" ? "요청 처리와 객체 상태" : "원리와 적용 범위"}</summary>{note.explanation.slice(basics).map((text, index) => <div className="study-reading-step" key={index}><h3>{guide.headings[basics + index]}</h3><p>{text.replace(/^더 알아보기: /, "")}</p></div>)}</details>}
    <section className="study-section"><h2>헷갈리기 쉬운 경계</h2><ul>{note.pitfalls.map((text) => <li key={text}>{text}</li>)}</ul></section>
    <section className="study-section"><h2>내 말로 설명해 보기</h2><p className="study-self-check">{note.checkQuestion}</p>{note.selfCheck && <div className="self-check-guide"><details><summary>힌트 보기</summary><p>{note.selfCheck.hint}</p></details><details><summary>핵심 포인트와 예시 답변</summary><h3>설명에 들어갈 핵심</h3><ul>{note.selfCheck.keyPoints.map((point) => <li key={point}>{point}</li>)}</ul><h3>예시 답변</h3><p>{note.selfCheck.exampleAnswer}</p><p className="muted">문장을 외우기보다 예제의 값과 실행 순서로 설명해 보세요.</p></details></div>}</section>
    {!!scenarios.length && <section className="study-section study-connections"><h2>상황에서 판단해 보기</h2>{scenarios.map((scenario) => <div key={scenario.id}><Link href={`/scenarios/${scenario.id}`}>{scenario.title} →</Link><p className="muted">{scenario.summary}</p></div>)}</section>}
    {!!note.relatedConceptIds.length && <section className="study-section study-connections"><h2>함께 읽을 개념</h2>{note.relatedConceptIds.map((id) => <Link key={id} href={`/notes/${id}`}>{getConcept(id)!.title} →</Link>)}</section>}
    <section className="study-section study-connections"><h2>이 노트와 연결된 질문 {questions.length}개</h2>{questions.slice(0, 8).map((question) => <Link key={question.id} href={`/questions/${question.id}`}>{question.sourceNumber}. {question.title} →</Link>)}{questions.length > 8 && <details><summary>질문 {questions.length - 8}개 더 보기</summary>{questions.slice(8).map((question) => <Link key={question.id} href={`/questions/${question.id}`}>{question.sourceNumber}. {question.title} →</Link>)}</details>}{!questions.length && <p className="muted">상황을 더 깊게 이해하기 위해 추가한 심화 개념입니다.</p>}</section>
    <StudyReferences references={note.references} /><p className="study-return"><Link href="/notes">← 모든 개념과 질문</Link></p>
  </article></main>;
}
