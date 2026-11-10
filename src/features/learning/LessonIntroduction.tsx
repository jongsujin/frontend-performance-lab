import Link from "next/link";
import { getCategory, type Lesson } from "../../content/learning/catalog";

export function LessonIntroduction({ lesson, onExperiment, embedded = false }: { lesson: Lesson; onExperiment: () => void; embedded?: boolean }) {
  const category = getCategory(lesson.categoryId)!;
  return <>
    {!embedded && <><nav className="breadcrumbs" aria-label="현재 위치"><Link href="/">CS 주제</Link><span>/</span><Link href={`/topics/${category.id}`}>{category.title}</Link><span>/</span><span aria-current="page">{lesson.title}</span></nav>
    <section className="lesson-introduction"><p className="eyebrow">{lesson.title}</p><h1>{lesson.question}</h1><p className="lead">{lesson.goal}</p><div className="concept-tags">{lesson.concepts.map((concept) => <span key={concept}>{concept}</span>)}</div></section></>}
    <nav aria-label="학습 단계"><ol className="learning-journey lesson-journey"><li><a href="#lesson-concept"><span>01</span> 개념 이해</a></li><li><a href="#lesson-scenario"><span>02</span> 상황과 예상</a></li><li><a href="#lesson-experiment" onClick={onExperiment}><span>03</span> 실행과 관찰</a></li><li><span>04</span> 설명과 재도전 · 실행 후</li></ol></nav>
    <section className="lesson-concept" aria-labelledby="lesson-concept" data-testid="lesson-concept"><p className="eyebrow">01 · 먼저 이해하기</p><h2 id="lesson-concept" tabIndex={-1}>{lesson.teaching.title}</h2><div className="concept-teaching">{lesson.teaching.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div><p className="concept-example"><strong>예를 들면</strong> {lesson.teaching.example}</p><a className="lesson-continue" href="#lesson-scenario">이 개념을 상황에 적용하기 →</a></section>
    <section className="lesson-scenario" aria-labelledby="lesson-scenario" data-testid="lesson-scenario"><p className="eyebrow">02 · 상황에 적용하기</p><h2 id="lesson-scenario" tabIndex={-1}>이번에는 무엇을 확인할까요?</h2><p className="scenario-situation">{lesson.scenario.situation}</p><dl className="scenario-controls"><div><dt>바꾸는 것</dt><dd>{lesson.scenario.change}</dd></div><div><dt>같게 두는 것</dt><dd>{lesson.scenario.fixed}</dd></div><div><dt>관찰할 근거</dt><dd>{lesson.scenario.evidence}</dd></div></dl><p className="muted">같은 정렬을 실행 위치·예약 방식·전달 비용의 관점에서 비교합니다.</p><a className="lesson-continue" href="#lesson-experiment" onClick={onExperiment}>실험으로 이동 →</a></section>
  </>;
}
