import Link from "next/link";
import { subjectForConcept } from "../../../content/learning/subjects";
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
  const subject = subjectForConcept(note.id);
  const guide = readingGuides[note.id];
  const basics = guide?.basics ?? note.explanation.length;
  const connections = <section className="study-section study-connections study-practice-links" id="concept-practice" aria-label="직접 실행해 보기"><h2>이 개념으로 실습하기</h2>{relatedPractices.map((practice) => <div key={practice.id}><Link href={practice.path}>{practice.title} · 동작 실습 →</Link><p>{practice.goal}</p></div>)}{experiments.map((experiment) => <div key={experiment.href}><Link href={experiment.href}>{experiment.label} →</Link><p>{experiment.reason}</p></div>)}</section>;
  const extension = ({ typescript: "ts", javascript: "js", tsx: "tsx", jsx: "jsx", css: "css", html: "html" } as Record<string, string>)[note.example.language.toLowerCase()] ?? "txt";
  return <main id="main"><LearningHeader /><article className="study-article"><nav className="breadcrumbs" aria-label="현재 위치"><Link href="/#categories-title">주제별 학습</Link><span>/</span><Link href={subject ? `/topics/${subject.id}` : "/notes"}>{subject?.title ?? "개념 노트"}</Link><span>/</span><span aria-current="page">{note.title}</span></nav><section className="study-intro"><p className="eyebrow">{subject?.title ?? categoryTitle(note.categoryId)}</p><h1>{note.title}</h1><p className="lead">{note.summary}</p></section>
    <nav className="subject-section-nav" aria-label="이 개념의 학습 경로"><a href="#concept-reading">개념 설명</a>{(!!relatedPractices.length || !!experiments.length) && <a href="#concept-practice">직접 실습</a>}{!!questions.length && <a href="#concept-questions">관련 질문 {questions.length}개</a>}</nav>
    {guide && <p className="learning-prerequisite">미리 알면 좋아요 · {guide.prerequisite}</p>}
    <section id="concept-reading" className="study-section"><h2>이럴 때 필요해요</h2><p>{note.why}</p></section>
    <section className="study-section"><h2>어떻게 동작하나요?</h2>{note.explanation.slice(0, basics).map((text, index) => <div className="study-reading-step" key={index}>{guide && <h3>{guide.headings[index]}</h3>}<p>{text}</p></div>)}</section>
    <section className="study-section"><h2>코드 예제로 살펴보기</h2><p className="muted">동작을 설명하는 읽기 전용 예제입니다.</p><CodeWindow filename={`example.${extension}`} source={note.example.code} language={note.example.language} /><p>{note.example.explanation}</p></section>
    {(!!relatedPractices.length || !!experiments.length) && connections}
    {guide && note.explanation.length > basics && <details className="study-section study-more"><summary>더 알아보기 · {note.id === "react-state-snapshot" ? "배칭과 객체 상태 업데이트" : "심화 원리와 적용 범위"}</summary>{note.explanation.slice(basics).map((text, index) => <div className="study-reading-step" key={index}><h3>{guide.headings[basics + index]}</h3><p>{text.replace(/^더 알아보기: /, "")}</p></div>)}</details>}
    <section className="study-section"><h2>자주 헷갈리는 포인트</h2><ul>{note.pitfalls.map((text) => <li key={text}>{text}</li>)}</ul></section>
    <section className="study-section"><h2>내 말로 설명해 보기</h2><p className="study-self-check">{note.checkQuestion}</p>{note.selfCheck && <div className="self-check-guide"><details><summary>힌트 보기</summary><p>{note.selfCheck.hint}</p></details><details><summary>핵심 포인트와 예시 답변</summary><h3>설명에 들어갈 핵심</h3><ul>{note.selfCheck.keyPoints.map((point) => <li key={point}>{point}</li>)}</ul><h3>예시 답변</h3><p>{note.selfCheck.exampleAnswer}</p><p className="muted">문장을 그대로 외우기보다 예제의 값과 실행 흐름을 떠올리며 설명해 보세요.</p></details></div>}</section>
    {!!scenarios.length && <section className="study-section study-connections"><h2>실전 시나리오에 적용해 보기</h2>{scenarios.map((scenario) => <div key={scenario.id}><Link href={`/scenarios/${scenario.id}`}>{scenario.title} →</Link><p className="muted">{scenario.summary}</p></div>)}</section>}
    {!!note.relatedConceptIds.length && <section className="study-section study-connections"><h2>함께 읽으면 좋은 개념</h2>{note.relatedConceptIds.map((id) => <Link key={id} href={`/notes/${id}`}>{getConcept(id)!.title} →</Link>)}</section>}
    <section id="concept-questions" className="study-section study-connections"><h2>관련 면접 질문 {questions.length}개</h2>{questions.slice(0, 8).map((question) => <Link key={question.id} href={`/questions/${question.id}`}>{question.sourceNumber}. {question.title} →</Link>)}{questions.length > 8 && <details><summary>질문 {questions.length - 8}개 더 보기</summary>{questions.slice(8).map((question) => <Link key={question.id} href={`/questions/${question.id}`}>{question.sourceNumber}. {question.title} →</Link>)}</details>}{!questions.length && <p className="muted">실전 설계 시나리오를 깊이 이해하기 위해 추가한 심화 개념 노트입니다.</p>}</section>
    <StudyReferences references={note.references} /><p className="study-return"><Link href={subject ? `/topics/${subject.id}` : "/notes"}>← {subject?.title ?? "모든 개념과 질문"}</Link></p>
  </article></main>;
}
