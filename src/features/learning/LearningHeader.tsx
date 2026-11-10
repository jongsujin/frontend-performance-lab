import Link from "next/link";

export function LearningHeader() {
  return <header>
    <Link className="wordmark" href="/" aria-label="실험실 홈">Performance Lab</Link>
    <nav className="header-links" aria-label="주 메뉴"><Link href="/notes">개념 노트</Link><Link href="/scenarios">상황 풀기</Link><Link href="/">CS 주제</Link><Link href="/runs">실행 기록</Link></nav>
  </header>;
}
