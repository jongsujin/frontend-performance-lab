import Link from "next/link";
import { LearningAction } from "../../../features/knowledge/LearningAction";
import { subjectForConcept } from "../../../content/learning/subjects";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getConcept, getQuestion, questions, source } from "../../../content/knowledge/catalog";
import { LearningHeader } from "../../../features/learning/LearningHeader";
import { StudyReferences } from "../../../features/knowledge/StudyReferences";

export const dynamicParams = false;
export function generateStaticParams() { return questions.map(({ id }) => ({ id })); }
type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: `${getQuestion((await params).id)?.title ?? "학습 질문"} | Frontend Performance Lab` }; }
export default async function QuestionPage({ params }: Props) {
  const question = getQuestion((await params).id); if (!question) notFound();
  const subject = subjectForConcept(question.conceptIds[0]);
  const references = question.conceptIds.flatMap(id => getConcept(id)!.references);
  return <main id="main"><LearningHeader /><article className="study-article"><nav className="breadcrumbs" aria-label="현재 위치"><Link href="/#categories-title">주제별 학습</Link><span>/</span><Link href={subject ? `/topics/${subject.id}` : "/notes"}>{subject?.title ?? "개념과 질문"}</Link><span>/</span><span aria-current="page">질문 {question.sourceNumber}</span></nav><section className="study-intro"><p className="eyebrow">질문 {question.sourceNumber} · {question.kind === "experience" ? "경험 답변 가이드" : question.kind === "exercise" ? "구현 연습" : "실전 면접 답변"}</p><h1>{question.title}</h1></section>
    {question.duplicateOf && <p className="muted">같은 개념을 묻는 <Link href={`/questions/${question.duplicateOf}`}>질문 {getQuestion(question.duplicateOf)!.sourceNumber}</Link>과 함께 정리했습니다. 원본 번호는 보존합니다.</p>}
    <section className="study-section"><h2>{question.kind === "experience" ? "실제 경험으로 답변 구성하기" : "이렇게 답해 보세요 (핵심 답변)"}</h2><p>{question.answer}</p></section>
    <section className="study-section"><h2>함께 설명하면 좋은 이유 (꼬리질문 대비)</h2><ol>{question.reasoning.map((text) => <li key={text}>{text}</li>)}</ol></section>
    <section className="study-section"><h2>면접에서 자주 하는 실수</h2><p>{question.pitfall}</p></section>
    <section className="study-section study-connections"><h2>원리와 예제까지 읽기</h2><div className="learning-actions">{question.conceptIds.map(id => { const note = getConcept(id)!; return <LearningAction key={id} href={`/notes/${id}`} kind="개념 노트" title={note.title} description={note.summary} />; })}</div></section>
    <StudyReferences references={question.sourceRefs.map((url) => ({ title: references.find(reference => reference.url === url)?.title ?? `${new URL(url).hostname} 공식 참고자료`, url }))} /><p className="muted"><a href={source.sourceUrl} target="_blank" rel="noreferrer">질문 목록 출처 ↗</a> · 원본 {question.sourceNumber}번을 바탕으로 질문과 답변을 새로 정리했습니다.</p><p className="study-return"><Link href={subject ? `/topics/${subject.id}` : "/notes"}>← {subject?.title ?? "개념과 질문 목록"}</Link></p>
  </article></main>;
}
