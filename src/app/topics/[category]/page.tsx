import Link from "next/link";
import { practices } from "../../../content/learning/practices";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCategory, learningCategories, lessons, lessonPath } from "../../../content/learning/catalog";
import { LearningHeader } from "../../../features/learning/LearningHeader";

export const dynamicParams = false;
export function generateStaticParams() { return learningCategories.map(({ id }) => ({ category: id })); }
type Props = { params: Promise<{ category: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = getCategory((await params).category);
  return { title: `${category?.title ?? "CS 주제"} | Frontend Performance Lab` };
}
export default async function CategoryPage({ params }: Props) {
  const category = getCategory((await params).category);
  if (!category) notFound();
  const availablePractices = practices.filter((practice) => practice.categoryId === category.id);
  const available = lessons.filter((lesson) => lesson.categoryId === category.id);
  return <main id="main"><LearningHeader />
    <nav className="breadcrumbs" aria-label="현재 위치"><Link href="/">CS 주제</Link><span>/</span><span aria-current="page">{category.title}</span></nav>
    <section className="catalog-intro"><p className="eyebrow">01 주제 선택 → 02 소주제 선택</p><h1>{category.title}</h1><p className="lead">{category.description}</p><p className="muted">소주제를 고르면 개념 설명부터 시작합니다. 상황에 적용해 예상하고, 실제 실행 결과를 읽은 뒤 다른 상황에도 적용해 보세요.</p></section>
    <section className="lesson-list" aria-label="소주제 목록">{available.map((lesson, i) => <Link href={lessonPath(lesson.id)} className="lesson-card" key={lesson.id}>
      <span className="lesson-number">{String(i + 1).padStart(2, "0")}</span><div><p className="eyebrow">{lesson.title}</p><h2>{lesson.question}</h2><p>{lesson.goal}</p><div className="concept-tags">{lesson.concepts.map((concept) => <span key={concept}>{concept}</span>)}</div></div><span className="card-action">개념부터 배우기 ↗</span>
    </Link>)}{availablePractices.map((practice, i) => <Link href={practice.path} className="lesson-card" key={practice.id}><span className="lesson-number">{String(available.length + i + 1).padStart(2, "0")}</span><div><p className="eyebrow">작은 동작 실습 · {practice.title}</p><h2>{practice.question}</h2><p>{practice.goal}</p></div><span className="card-action">개념부터 배우기 ↗</span></Link>)}{category.planned.map((title) => <article className="lesson-card planned-lesson" key={title}><span className="lesson-number">…</span><div><span className="planned-tag">준비 중</span><h2>{title}</h2><p>아직 실행할 수 없는 소주제입니다.</p></div></article>)}</section>
    {!available.length && !availablePractices.length && <aside className="catalog-notice"><h2>지금은 다른 주제부터 실험해 보세요.</h2><p>이 카테고리의 실험은 준비 중입니다. 현재 실행 가능한 주제는 JavaScript 실행 모델과 병렬 처리입니다.</p><Link href="/topics/javascript-runtime">JavaScript 소주제 보기 →</Link></aside>}
    <footer><Link href="/">← 모든 CS 주제</Link><span>개념 → 상황 → 실험 → 설명과 재도전</span></footer>
  </main>;
}
