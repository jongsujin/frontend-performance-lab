"use client";

import Link from "next/link";
import { useState } from "react";
import type { KnowledgeCategory, KnowledgeQuestion } from "../../content/knowledge/types";

type NoteSummary = { id: string; categoryId: string; title: string; summary: string; questionCount: number };
type QuestionSummary = Pick<KnowledgeQuestion, "id" | "sourceNumber" | "categoryId" | "title" | "kind"> & { preview: string };
const PAGE_SIZE = 20;

export function KnowledgeLibrary({ categories, concepts, questions }: {
  categories: KnowledgeCategory[]; concepts: NoteSummary[]; questions: QuestionSummary[];
}) {
  const [mode, setMode] = useState<"concepts" | "questions">("concepts");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const needle = query.trim().toLowerCase();
  const categoryName = (id: string) => categories.find((item) => item.id === id)?.title ?? id;
  const matchingConcepts = concepts.filter((item) => (category === "all" || item.categoryId === category) && `${item.title} ${item.summary} ${categoryName(item.categoryId)}`.toLowerCase().includes(needle));
  const matchingQuestions = questions.filter((item) => (category === "all" || item.categoryId === category) && `${item.id} ${item.sourceNumber} ${item.title} ${categoryName(item.categoryId)}`.toLowerCase().includes(needle));
  const total = mode === "concepts" ? matchingConcepts.length : matchingQuestions.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  return <>
    <nav className="workspace-nav" aria-label="학습 자료 유형"><button aria-pressed={mode === "concepts"} onClick={() => { setMode("concepts"); setPage(0); }}>개념 노트 {concepts.length}</button><button aria-pressed={mode === "questions"} onClick={() => { setMode("questions"); setPage(0); }}>질문 목록 {questions.length}</button></nav>
    <div className="knowledge-filters"><label>카테고리<select value={category} onChange={(event) => { setCategory(event.target.value); setPage(0); }}><option value="all">전체 카테고리</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label><label>개념이나 질문 검색<input type="search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="예: Promise, 렌더링, 197" /></label></div>
    <p className="muted" role="status">{total}개 자료 · {page + 1} / {pages}페이지</p>
    <div className="knowledge-list">{mode === "concepts" ? matchingConcepts.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((item) => <article key={item.id}><p className="eyebrow">{categoryName(item.categoryId)} · 관련 질문 {item.questionCount}개</p><h2><Link href={`/notes/${item.id}`}>{item.title} →</Link></h2><p>{item.summary}</p></article>) : matchingQuestions.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((item) => <article key={item.id}><p className="eyebrow">{categoryName(item.categoryId)} · 질문 {item.sourceNumber}{item.kind === "experience" ? " · 경험 답변 가이드" : item.kind === "exercise" ? " · 구현 연습" : " · 실전 면접 답변"}</p><h2><Link href={`/questions/${item.id}`}>{item.title} →</Link></h2><p>{item.preview}</p></article>)}</div>
    {!total && <p className="empty-state">일치하는 자료가 없습니다. 검색어나 카테고리를 바꿔 보세요.</p>}
    <nav className="knowledge-pagination" aria-label="학습 자료 페이지"><button disabled={page === 0} onClick={() => setPage((value) => value - 1)}>이전 자료</button><span>{page + 1} / {pages}</span><button disabled={page + 1 >= pages} onClick={() => setPage((value) => value + 1)}>다음 자료</button></nav>
  </>;
}
