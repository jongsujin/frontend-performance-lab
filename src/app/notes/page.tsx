import type { Metadata } from "next";
import { categories, concepts, questions } from "../../content/knowledge/catalog";
import { LearningHeader } from "../../features/learning/LearningHeader";
import { KnowledgeLibrary } from "../../features/knowledge/KnowledgeLibrary";

export const metadata: Metadata = { title: "개념과 질문 전체 검색 | Frontend Performance Lab" };
export default function NotesPage() {
  return <main id="main"><LearningHeader /><section className="study-intro"><p className="eyebrow">전체 검색 · 개념 노트와 면접 질문</p><h1>개념과 질문 찾아보기</h1><p className="lead">개념 노트로 핵심 원리를 먼저 익히고, 질문 목록에서 실전 면접 답변을 정리해 보세요. 실습이 연결된 노트에서는 바로 코드를 실행해 볼 수 있습니다.</p><p className="muted">면접 질문 {questions.length}개 · 카테고리 {categories.length}개 · 개념 노트 {concepts.length}개</p></section>
    <KnowledgeLibrary categories={categories} concepts={concepts.map(({ id, categoryId, title, summary }) => ({ id, categoryId, title, summary, questionCount: questions.filter((question) => question.conceptIds.includes(id)).length }))} questions={questions.map(({ id, sourceNumber, categoryId, title, kind, answer }) => ({ id, sourceNumber, categoryId, title, kind, preview: answer.split(/(?<=[.!?])\s+/)[0] ?? answer }))} />
    <p className="content-policy">공식 문서와 표준 명세를 바탕으로 직접 정리한 개념 노트와 예시 답안입니다. 서비스 요구사항에 따라 다른 선택도 가능하며, 각 문서 하단의 참고 자료에서 원문을 확인할 수 있습니다.</p><details className="study-references"><summary>질문 출처와 SQLite 데이터베이스</summary><p>원본 질문 번호를 보존하면서 질문과 답변, 개념 노트를 새로 작성했습니다. 경험을 묻는 문항은 답변 구성 가이드로 구분해 안내합니다.</p><a href="/data/cs-knowledge.sqlite" download>질문·개념·시나리오 SQLite 데이터베이스 내려받기</a></details>
  </main>;
}
