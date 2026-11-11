import Link from "next/link";
import { lessonPath } from "../content/learning/catalog";
import { subjects, subjectActivities } from "../content/learning/subjects";
import { LearningHeader } from "../features/learning/LearningHeader";
import { mainThreadExperiment } from "../content/experiments/main-thread";
import { scenarioGroups } from "../content/knowledge/catalog";

export default function Home() {
  return <main id="main"><LearningHeader />
    <section className="catalog-intro home-learning-intro" aria-labelledby="title"><p className="eyebrow">FRONTEND PERFORMANCE LAB</p><h1 id="title">개념 · 판단 · 실험</h1><p className="lead">프론트엔드 핵심 원리를 개념 노트로 익히고, 실전 설계 시나리오와 코드 실습으로 직접 확인해 보세요.</p></section>
    <section aria-labelledby="categories-title"><div className="section-heading"><h2 id="categories-title">주제별 학습</h2></div><div className="subject-grid">{subjects.map((subject, index) => <Link className="subject-card" href={`/topics/${subject.id}`} key={subject.id}><span className="subject-index">{String(index + 1).padStart(2, "0")}</span><h3>{subject.title} →</h3><p>{subject.conceptIds.length ? `개념 ${subject.conceptIds.length}개` : "준비 중"}{subjectActivities(subject).length ? ` · 실습 ${subjectActivities(subject).length}개` : ""}</p></Link>)}</div></section>
    <section className="home-design-topics" aria-labelledby="design-topics-title"><h2 id="design-topics-title">서비스를 설계한다면</h2><nav aria-label="서비스 설계 주제">{scenarioGroups.map((group) => <Link href={`/scenarios#${group.id}`} key={group.id}>{group.title} →</Link>)}</nav></section>
    <section className="recommended-lesson home-first-lesson" aria-labelledby="recommended-title"><div><p className="eyebrow">가볍게 시작하기 · 짧은 코드 퀴즈</p><h2 id="recommended-title">Promise 안의 코드는 어떤 순서로 출력될까요?</h2><p className="muted">출력 순서를 먼저 예상해 보고 실제 실행 결과와 비교해 보세요.</p></div><Link className="home-cta" href={lessonPath("microtasks")}>출력 순서 퀴즈 시작 →</Link></section>
    <details className="catalog-resources"><summary>성능 측정 비교와 원본 데이터</summary><p>네 가지 정렬 전략을 한 번에 비교하거나 대용량 데이터를 직접 탐색하려면 전체 실험 화면을 열어 보세요.</p><Link href={mainThreadExperiment.path}>전체 전략 비교·데이터 탐색 →</Link><p className="muted">상세 분석 글은 준비 중입니다. 실험 화면의 개념 해설과 별도로 원본 측정값과 Chrome trace를 함께 보존합니다.</p><a href="https://github.com/jongsujin/frontend-performance-lab/tree/main/results">원본 측정 자료 ↗</a></details>
    <footer><span>Fanta Jin · Frontend Performance Lab</span><nav aria-label="관련 링크"><Link href="/notes">개념과 질문 전체 검색</Link><Link href="/runs">측정 기록</Link><a href="https://github.com/jongsujin/frontend-performance-lab">GitHub ↗</a><a href="https://www.fantajin.com">Fanta Jin 블로그 ↗</a></nav></footer>
  </main>;
}
