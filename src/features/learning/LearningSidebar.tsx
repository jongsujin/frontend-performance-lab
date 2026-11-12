"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";
import { subjects } from "../../content/learning/subjects";

export function LearningSidebar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [, route, id] = pathname.split("/");
  const activeSubject = subjects.find(subject =>
    (route === "topics" && subject.id === id) ||
    (route === "notes" && subject.conceptIds.includes(id)) ||
    (route === "learn" && subject.lessonIds.includes(id)) ||
    (route === "practice" && subject.practiceIds.includes(id))
  );
  const current = (href: string) => pathname === href ? "page" as const : undefined;
  return <aside className="learning-sidebar" aria-label="학습 공간">
    <Link className="sidebar-brand" href="/" aria-label="실험실 홈"><span aria-hidden="true">[ ]</span>Performance Lab</Link>
    <ThemeToggle />
    <div className="sidebar-menu">
      <button className="sidebar-toggle" type="button" aria-expanded={menuOpen} aria-controls="learning-navigation" onClick={() => setMenuOpen(!menuOpen)}>학습 메뉴 <span aria-hidden="true">{menuOpen ? "−" : "+"}</span></button>
      <div id="learning-navigation" onClick={(event) => { if ((event.target as HTMLElement).closest("a")) setMenuOpen(false); }} className={`sidebar-menu-body${menuOpen ? " is-open" : ""}`}>
        <nav className="sidebar-primary" aria-label="주 메뉴">
          <Link href="/" aria-current={current("/")}>학습 홈 <span aria-hidden="true">⌂</span></Link>
          <Link href="/notes" aria-current={current("/notes")}>전체 검색 <span aria-hidden="true">↗</span></Link>
          <Link href="/scenarios" aria-current={pathname.startsWith("/scenarios") ? "page" : undefined}>상황 판단 <span aria-hidden="true">↗</span></Link>
        </nav>
        <p className="sidebar-label">주제별 학습</p>
        <nav className="sidebar-subjects" aria-label="학습 주제">{subjects.map((subject, index) => <Link key={subject.id} href={`/topics/${subject.id}`} data-active={activeSubject?.id === subject.id || undefined} aria-current={current(`/topics/${subject.id}`)}><span className="sidebar-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>{subject.title}</Link>)}</nav>
        <nav className="sidebar-tools" aria-label="측정 도구"><Link href="/experiments/main-thread" aria-current={current("/experiments/main-thread")}>전략 비교·데이터 탐색</Link><Link href="/runs" aria-current={current("/runs")}>측정 기록</Link></nav>
      </div>
    </div>
    <p className="sidebar-footnote">개념을 읽고<br />코드로 확인하는 공간</p>
  </aside>;
}
