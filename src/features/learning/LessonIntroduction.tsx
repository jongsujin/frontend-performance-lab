import Link from "next/link";
import { getCategory, type Lesson } from "../../content/learning/catalog";

export function LessonIntroduction({ lesson }: { lesson: Lesson }) {
  const category = getCategory(lesson.categoryId)!;
  return <>
    <nav className="breadcrumbs" aria-label="현재 위치"><Link href="/">CS 주제</Link><span>/</span><Link href={`/topics/${category.id}`}>{category.title}</Link><span>/</span><span aria-current="page">{lesson.title}</span></nav>
    <section className="lesson-introduction"><p className="eyebrow">{lesson.title}</p><h1>{lesson.question}</h1><p className="lead">{lesson.goal}</p><div className="concept-tags">{lesson.concepts.map((concept) => <span key={concept}>{concept}</span>)}</div></section>
    <ol className="learning-journey lesson-journey" aria-label="학습 순서"><li><span>01</span> 질문과 예상</li><li><span>02</span> 조건 선택</li><li><span>03</span> 실행과 관찰</li><li><span>04</span> 결과와 해석</li></ol>
  </>;
}
