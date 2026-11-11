import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { concepts, questionsForConcept } from "../../../content/knowledge/catalog";
import { getSubject, subjectActivities, subjects, topicRouteIds } from "../../../content/learning/subjects";
import { LearningHeader } from "../../../features/learning/LearningHeader";

export const dynamicParams = false;
export function generateStaticParams() { return topicRouteIds.map(category => ({ category })); }
type Props = { params: Promise<{ category: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${getSubject((await params).category)?.title ?? "CS 주제"} | Frontend Performance Lab` };
}
export default async function CategoryPage({ params }: Props) {
  const subject = getSubject((await params).category);
  if (!subject) notFound();
  const notes = subject.conceptIds.map(id => concepts.find(c => c.id === id)!);
  const activities = subjectActivities(subject);
  const next = subjects[subjects.indexOf(subject) + 1];
  return <main id="main"><LearningHeader />
    <nav className="breadcrumbs" aria-label="현재 위치"><Link href="/#categories-title">주제별 학습</Link><span>/</span><span aria-current="page">{subject.title}</span></nav>
    <section className="catalog-intro"><h1>{subject.title}</h1><p className="muted">개념 노트 {notes.length}개 · 직접 실습 {activities.length}개</p></section>
    <nav className="subject-section-nav" aria-label="주제 안에서 이동">{!!notes.length && <a href="#subject-concepts">개념 노트 ({notes.length})</a>}{!!activities.length && <a href="#subject-activities">직접 실습 ({activities.length})</a>}</nav>
    {!!notes.length && <section aria-labelledby="subject-concepts"><h2 id="subject-concepts">개념 노트</h2><div className="subject-concept-list">{notes.map((note, index) => {
      const questions = questionsForConcept(note.id);
      return <article key={note.id}><span className="subject-index">{String(index + 1).padStart(2, "0")}</span><div><h3><Link href={`/notes/${note.id}`}>{note.title} →</Link></h3><p>{note.summary}</p>{!!questions.length && <details><summary>관련 질문 {questions.length}개</summary><ul>{questions.map(q => <li key={q.id}><Link href={`/questions/${q.id}`}>{q.title} →</Link></li>)}</ul></details>}</div></article>;
    })}</div></section>}
    {!!activities.length && <section id="subject-activities" className="subject-activities" aria-label="소주제 목록"><h2>직접 실습</h2><div className="knowledge-list">{activities.map(activity => <article key={activity.id}><h3><Link href={activity.path}>{activity.title} →</Link></h3><p>{activity.description}</p></article>)}</div></section>}
    {!notes.length && !activities.length && <aside className="catalog-notice"><h2>준비 중</h2><p>Next.js 전용 개념 노트와 실습은 준비 중입니다. SSR·CSR·라우팅과 전달 전략은 프론트엔드 설계 주제에서 먼저 살펴볼 수 있습니다.</p><Link href="/topics/engineering">라우팅·CSR·SSR·SEO와 전달 전략 보러 가기 →</Link></aside>}
    <footer><Link href="/#categories-title">← 주제별 학습</Link>{next && <Link href={`/topics/${next.id}`}>{next.title} →</Link>}</footer>
  </main>;
}
