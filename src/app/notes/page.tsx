import type { Metadata } from "next";
import { categories, concepts, questions } from "../../content/knowledge/catalog";
import { LearningHeader } from "../../features/learning/LearningHeader";
import { KnowledgeLibrary } from "../../features/knowledge/KnowledgeLibrary";

export const metadata: Metadata = { title: "CS 개념 노트 | Frontend Performance Lab" };
export default function NotesPage() {
  return <main id="main"><LearningHeader /><section className="study-intro"><p className="eyebrow">개념에서 상황으로, 상황에서 실험으로</p><h1>CS 개념 노트</h1><p className="lead">원리를 쉽게 풀어 쓴 개념 노트와, 실제 면접처럼 내 말로 정리해 보는 질문 답변을 함께 제공합니다.</p><p className="muted">원본 질문 {questions.length}개 · 카테고리 {categories.length}개 · 개념 노트 {concepts.length}개</p></section>
    <KnowledgeLibrary categories={categories} concepts={concepts.map(({ id, categoryId, title, summary }) => ({ id, categoryId, title, summary, questionCount: questions.filter((question) => question.conceptIds.includes(id)).length }))} questions={questions.map(({ id, sourceNumber, categoryId, title, kind, answer }) => ({ id, sourceNumber, categoryId, title, kind, preview: answer.split(/(?<=[.!?])\s+/)[0] ?? answer }))} />
    <details className="study-references"><summary>질문 출처와 데이터베이스</summary><p>질문은 원래 번호를 보존하며 다시 다듬었습니다. 답변과 개념 노트는 공식 자료를 참고해 새로 작성했고 개인 경험은 답변 가이드로 구분했습니다. Notion 동기화는 하지 않습니다.</p><a href="/data/cs-knowledge.sqlite" download>질문·개념·상황 SQLite 데이터베이스 내려받기</a></details>
  </main>;
}
