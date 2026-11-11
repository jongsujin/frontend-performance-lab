import Link from "next/link";

export function LearningHeader() {
  return <header>
    <Link className="wordmark" href="/" aria-label="실험실 홈">Performance Lab</Link>
    <nav className="header-links" aria-label="주 메뉴"><Link href="/#categories-title">주제별 학습</Link><Link href="/scenarios">상황 판단</Link><Link href="/notes">전체 검색</Link></nav>
  </header>;
}
