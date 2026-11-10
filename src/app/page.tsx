import Link from "next/link";
import { learningCategories, lessons, lessonPath } from "../content/learning/catalog";
import { LearningHeader } from "../features/learning/LearningHeader";
import { mainThreadExperiment } from "../content/experiments/main-thread";

export default function Home() {
  return <main id="main"><LearningHeader />
    <section className="catalog-intro home-learning-intro" aria-labelledby="title"><p className="eyebrow">FRONTEND PERFORMANCE LAB</p><h1 id="title">브라우저를 이해하는<br />작은 실험들.</h1><p className="lead">JavaScript의 실행부터 브라우저 렌더링까지. 직접 실행하고, 비교하고, 결과를 읽습니다.</p></section>
    <ol className="learning-journey" aria-label="학습 흐름"><li><span>01</span> 주제와 소주제</li><li><span>02</span> 예상과 조건</li><li><span>03</span> 실험과 관찰</li><li><span>04</span> 결과와 해석</li></ol>
    <section aria-labelledby="categories-title"><div className="section-heading"><h2 id="categories-title">주제별 실험</h2><span className="muted">{lessons.length}개 학습 실험</span></div><div className="category-grid">{learningCategories.map((category, index) => {
      const count = lessons.filter((lesson) => lesson.categoryId === category.id).length;
      return <article className="category-card" key={category.id}><div className="category-card-top"><span className="category-symbol">{String(index + 1).padStart(2, "0")}</span><span className={count ? "available-tag" : "planned-tag"}>{count ? `${count}개 실험` : "준비 중"}</span></div><h3><Link href={`/topics/${category.id}`}>{category.title}<span className="sr-only"> 소주제 보기</span></Link></h3><p>{category.description}</p><div className="category-preview">{count ? lessons.filter((lesson) => lesson.categoryId === category.id).map((lesson) => <Link href={lessonPath(lesson.id)} key={lesson.id}>{lesson.title} ↗</Link>) : category.planned.join(" · ")}</div></article>;
    })}</div></section>
    <section className="recommended-lesson" aria-labelledby="recommended-title"><div><p className="eyebrow">처음이라면 이 질문부터</p><h2 id="recommended-title">Promise로 감싸면 화면 멈춤이 해결될까요?</h2><p className="muted">JavaScript 실행 모델 / 이벤트 루프와 Microtask</p><span className="status">실행 비교 가능</span></div><Link className="home-cta" href={lessonPath("microtasks")}>첫 학습 실험 시작 →</Link></section>
    <details className="catalog-resources"><summary>전체 실행 비교와 분석 자료</summary><p>모든 전략을 한 번에 비교하거나 데이터를 탐색하려면 전체 실험 화면을 사용하세요.</p><Link href={mainThreadExperiment.path}>데이터 탐색 시작 →</Link><p className="muted">분석 글은 준비 중입니다. 학습 화면의 개념 해설과 별도로 원본 측정값과 trace를 보존합니다.</p><a href="https://github.com/jongsujin/frontend-performance-lab/tree/main/results">원본 측정 자료 ↗</a></details>
    <footer><span>Fanta Jin · Frontend Performance Lab</span><nav aria-label="관련 링크"><a href="https://github.com/jongsujin/frontend-performance-lab">GitHub ↗</a><a href="https://www.fantajin.com">Fanta Jin 블로그 ↗</a></nav></footer>
  </main>;
}
