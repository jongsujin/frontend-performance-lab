import Link from "next/link";
import { getCategory, type Lesson } from "../../content/learning/catalog";

export function LessonIntroduction({ lesson }: { lesson: Lesson }) {
  const category = getCategory(lesson.categoryId)!;
  return <>
    <nav className="breadcrumbs" aria-label="현재 위치"><Link href="/">CS 주제</Link><span>/</span><Link href={`/topics/${category.id}`}>{category.title}</Link><span>/</span><span aria-current="page">{lesson.title}</span></nav>
    <section className="lesson-introduction"><p className="eyebrow">질문 · {lesson.title}</p><h1>{lesson.question}</h1><p className="lead">{lesson.goal}</p></section>

  </>;
}
