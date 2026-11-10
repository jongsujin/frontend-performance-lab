import Link from "next/link";
import { practices } from "../content/learning/practices";
import { learningCategories, lessons, lessonPath } from "../content/learning/catalog";
import { LearningHeader } from "../features/learning/LearningHeader";
import { mainThreadExperiment } from "../content/experiments/main-thread";
import { concepts, questions, scenarios } from "../content/knowledge/catalog";

export default function Home() {
  return <main id="main"><LearningHeader />
    <section className="catalog-intro home-learning-intro" aria-labelledby="title"><p className="eyebrow">FRONTEND PERFORMANCE LAB</p><h1 id="title">개념을 읽고, 상황을 풀고,<br />실험으로 확인합니다.</h1><p className="lead">CS 질문을 원리와 예제로 정리했습니다. 티켓팅부터 큰 데이터 화면까지, 선택의 이유를 생각하고 직접 확인해 보세요.</p></section>
    <section className="knowledge-entry" aria-label="학습 시작점"><div><p className="eyebrow">01 · 이해하기</p><h2><Link href="/notes">개념 노트 →</Link></h2><p>질문 {questions.length}개와 개념 {concepts.length}개를 카테고리별로 읽습니다.</p></div><div><p className="eyebrow">02 · 판단하기</p><h2><Link href="/scenarios">상황 풀기 →</Link></h2><p>{scenarios.length}개 프론트엔드 상황에서 선택의 결과와 비용을 살펴봅니다.</p></div><div><p className="eyebrow">03 · 확인하기</p><h2><Link href="#categories-title">기존 실험실 →</Link></h2><p>퀴즈·React 상태·대용량 정렬·Worker를 실제 코드로 실행합니다.</p></div></section>
    <ol className="learning-journey" aria-label="학습 흐름"><li><span>01</span> 개념 이해</li><li><span>02</span> 상황과 예상</li><li><span>03</span> 실험과 관찰</li><li><span>04</span> 설명과 재도전</li></ol>
    <section aria-labelledby="categories-title"><div className="section-heading"><h2 id="categories-title">주제별 실험</h2><span className="muted">{lessons.length}개 측정 소주제 · {practices.length}개 동작 실습</span></div><div className="category-grid">{learningCategories.map((category, index) => {
      const categoryLessons = lessons.filter((lesson) => lesson.categoryId === category.id);
      const categoryPractices = practices.filter((practice) => practice.categoryId === category.id);
      const count = categoryLessons.length + categoryPractices.length;
      return <article className="category-card" key={category.id}><div className="category-card-top"><span className="category-symbol">{String(index + 1).padStart(2, "0")}</span><span className={count ? "available-tag" : "planned-tag"}>{count ? `${count}개 소주제` : "준비 중"}</span></div><h3><Link href={`/topics/${category.id}`}>{category.title}<span className="sr-only"> 소주제 보기</span></Link></h3><p>{category.description}</p><div className="category-preview">{count ? <>{categoryLessons.map((lesson) => <Link href={lessonPath(lesson.id)} key={lesson.id}>{lesson.title} ↗</Link>)}{categoryPractices.map((practice) => <Link href={practice.path} key={practice.id}>{practice.title} ↗</Link>)}</> : category.planned.join(" · ")}</div></article>;
    })}</div></section>
    <section className="recommended-lesson" aria-labelledby="recommended-title"><div><p className="eyebrow">처음이라면 이 질문부터</p><h2 id="recommended-title">Promise로 감싸면 화면 멈춤이 해결될까요?</h2><p className="muted">먼저 짧은 코드의 출력 순서를 확인하고, 원하면 긴 정렬의 입력 반응을 비교하세요.</p><span className="status">실행 비교 가능</span></div><Link className="home-cta" href={lessonPath("microtasks")}>첫 학습 실험 시작 →</Link></section>
    <details className="catalog-resources"><summary>전체 실행 비교와 분석 자료</summary><p>모든 전략을 한 번에 비교하거나 데이터를 탐색하려면 전체 실험 화면을 사용하세요.</p><Link href={mainThreadExperiment.path}>데이터 탐색 시작 →</Link><p className="muted">분석 글은 준비 중입니다. 학습 화면의 개념 해설과 별도로 원본 측정값과 trace를 보존합니다.</p><a href="https://github.com/jongsujin/frontend-performance-lab/tree/main/results">원본 측정 자료 ↗</a></details>
    <footer><span>Fanta Jin · Frontend Performance Lab</span><nav aria-label="관련 링크"><a href="https://github.com/jongsujin/frontend-performance-lab">GitHub ↗</a><a href="https://www.fantajin.com">Fanta Jin 블로그 ↗</a></nav></footer>
  </main>;
}
