import Link from "next/link";
import { mainThreadExperiment } from "../content/experiments/main-thread";

export default function Home() {
  return (
    <main id="main">
      <header><span className="wordmark"><span className="brand-icon">F</span> Performance Lab</span><span className="edition">BROWSER EXPERIMENTS · 001</span></header>
      <section className="intro" aria-labelledby="title">
        <p className="eyebrow">Frontend Performance Lab</p>
        <h1 id="title">브라우저 성능을<br /><em>직접 비교하세요.</em></h1>
        <p className="lead">같은 데이터에 다른 실행 전략을 적용합니다. 브라우저가 멈추는 이유와 다시 반응하는 순간을 직접 확인하는 프론트엔드 실험실입니다.</p>
      </section>
      <section className="experiment" aria-labelledby="experiment-title">
        <div className="index">01 / MAIN THREAD</div>
        <div>
          <p className="status">실행 비교 가능</p>
          <h2 id="experiment-title">{mainThreadExperiment.title}</h2>
          <p>동기 처리 · Promise Microtask · Web Worker</p>
          <Link className="home-cta" href={mainThreadExperiment.path}>데이터 탐색 시작 →</Link>
          <p className="muted">동일한 이벤트 데이터로 네 실행 조건의 원본값을 확인할 수 있습니다. 통계·입력 반응을 확인하고 실행 기록과 원본값을 내려받으세요.</p>
        </div>
      </section>
      <section className="article-links" aria-label="분석 글">
        <p className="eyebrow">ANALYSIS / {mainThreadExperiment.experimentVersion}</p>
        <h2>분석과 측정 근거</h2>
        {mainThreadExperiment.articles.length ? <ul>{mainThreadExperiment.articles.map((article) => <li key={article.url}><a href={article.url}>{article.title} ↗</a><span> · {article.publishedAt} · 실험 {article.experimentVersion}</span></li>)}</ul> : <p className="muted">분석 글 준비 중입니다. 발행된 글을 이곳에서 실험·원본 데이터와 연결합니다.</p>}
        <p className="muted">주제: {mainThreadExperiment.topics.join(" · ")} · 블로그에 접속할 수 없어도 실험은 독립적으로 실행됩니다.</p>
      </section>
      <section className="principles" aria-label="실험 원칙">
        <article><span>01</span><h3>재현 가능한 입력</h3><p>같은 seed와 규모로 같은 데이터를 만듭니다.</p></article>
        <article><span>02</span><h3>분리된 측정 구간</h3><p>준비 비용과 계산, 화면 반영을 나눠 봅니다.</p></article>
        <article><span>03</span><h3>원본과 한계 공개</h3><p>결론에 앞서 실행 조건과 원본값을 남깁니다.</p></article>
      </section>
      <footer><span>실험 코드와 분석을 함께.</span><nav aria-label="관련 링크"><Link href="/runs">실행 기록</Link><a href="https://github.com/jongsujin/frontend-performance-lab">GitHub ↗</a><a href="https://www.fantajin.com">Fanta Jin 블로그 ↗</a></nav></footer>
    </main>
  );
}
