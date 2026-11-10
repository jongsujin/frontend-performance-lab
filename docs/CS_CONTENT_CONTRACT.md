# CS 학습 데이터 계약

## 결정

Notion은 초기 질문의 출처이며 동기화하지 않는다. 번호가 붙은 질문 197개를 보존하되, 질문 문장과 답변은 다시 작성한다. 원본 답변·개인 사례·인성 질문은 가져오지 않는다. 경험 질문에는 실제 경험을 꾸며 쓰지 않고 답변 구성 가이드를 제공한다.

기존 4개 학습 실험, Microtask 퀴즈, 데이터 비교·기록·측정은 유지한다. 개념 노트와 상황별 판단 학습을 별도 경로로 추가하고 관련 노트에서 기존 실행 경로로 연결한다.

## 저장

- 편집 원본: `src/content/knowledge/{javascript-typescript,react-frontend,systems-web}.json`
- 각 파일의 최상위: `{ "questions": [...], "concepts": [...] }`
- 이 계약을 따르는 JSON은 앱의 정적 콘텐츠 데이터다.
- 생성 스냅샷: `public/data/cs-knowledge.sqlite` (SQLite 실제 관계형 DB)
- DB 생성기에서 참조 무결성·질문 번호·중복 ID·카테고리·출처를 검증한다. 앱은 JSON을 읽어 서버 없이 정적 렌더링한다. SQLite 스냅샷은 이 데이터의 검색·이식·분석용 산출물이다.

## 질문

```typescript
type Question = {
  id: string; // q-001 ... q-197, 원본 번호 보존
  sourceNumber: number;
  categoryId: string;
  title: string; // 명확하게 다시 쓴 한국어 질문. 원본 번호·별표·장황한 경어 제외
  kind: "concept" | "experience" | "exercise";
  answer: string; // 직접 답변 150~400자 권장. 경험 질문은 작성 가이드
  reasoning: string[]; // 이유·비교·판단 지점 2개 이상
  pitfall: string; // 피해야 할 오해 또는 설명의 범위
  conceptIds: string[]; // 같은 authoring 파일의 실제 concept ID 1개 이상
  sourceRefs: string[]; // 확인한 공식 문서의 URL. 경험 문항은 필요 시 빈 배열
  duplicateOf?: string; // 같은 질문인 경우 대표 ID, 원본 번호는 삭제하지 않음
};
```

## 개념 노트

```typescript
type Concept = {
  id: string; // js-*, ts-*, react-*, fe-*, html-*, net-*, os-*, algo-*
  categoryId: string;
  title: string;
  summary: string; // 한 문장 핵심
  why: string; // 실무에서 왜 필요한지
  explanation: string[]; // 구체적인 원리와 경계 3문단 이상
  example: { language: string; code: string; explanation: string };
  pitfalls: string[]; // 2개 이상
  checkQuestion: string; // 스스로 설명해 볼 질문
  relatedConceptIds: string[]; // 존재하는 ID. 다른 묶음과의 연결은 통합 시 보완
  references: { title: string; url: string }[]; // 직접 확인한 공식 문서 1개 이상
};
```

categoryId는 `javascript`, `html-css`, `react`, `typescript`, `network`, `frontend-engineering`, `operating-systems`, `algorithms` 중 하나다.

## 집필 원칙

- 공식 문서를 찾아 읽고 사실을 확인한다. URL을 추측해서 참고자료로 만들지 않는다.
- 한 줄 정의를 반복하지 말고 동작 원리, 선택 조건, 잘못 적용했을 때의 결과를 설명한다.
- 비동기/병렬, Render/Commit, Promise 거부/기저 작업 취소, 인증/인가, HTTP/애플리케이션 보장 등의 경계를 구분한다.
- 자바스크립트 배열을 모든 언어의 고정 크기 연속 메모리 배열과 동일하게 설명하지 않는다.
- 현실에 없는 단정적 보안·성능·엔진 구현 보장은 피한다. 환경별 차이를 표시한다.
- 특정 조직 경험이나 수치를 창작하지 않는다. 문서에 없는 트랜잭션·멱등성 등은 상황 콘텐츠에서 추가 심화 개념으로 명시한다.
- 실행되지 않는 예제는 설명용 예제라고 표시한다. 노트의 코드 블록에 실행 버튼을 붙여 임의 실행하는 것으로 오해시키지 않는다.

## 통합과 검증

필수: 197개 질문의 ID/번호 연속성, 총 카테고리 8개, 질문→개념·개념→관련 개념·상황→개념의 참조 무결성, 공식 URL 형식, 개념의 필수 해설·예제·오해 항목, SQLite foreign_key_check와 JSON↔DB 개수 일치.

화면: `/notes`, `/notes/[concept]`, `/questions/[id]`, `/scenarios`, `/scenarios/[id]`. 카테고리는 노트 목록에서 선택한다. 문제를 풀지 않아도 노트를 읽을 수 있고 관련 질문·상황·실험 사이를 이동할 수 있어야 한다.

## T26: 처음 읽는 사람을 위한 설명 순서

기본 함수·useState 등 필요한 사전 지식은 짧게 먼저 안내한다. 상황에서 일어나는 현상 → 코드와 실제 값 → 쉬운 말로 이유 → 정확한 용어 순서로 연결한다. 한 문단에 여러 새 용어를 소개하지 않는다. 객체 불변성·배칭·동시 작업 실패와 같은 확장 설명은 기본 예제와 실습 연결 이후에 제공한다. 실행·저장 인프라의 경계는 필요한 위치나 ‘더 알아보기’에서 설명하며 첫 안내를 채우지 않는다.

이번 본문 검토 범위는 `js-promises`, `js-event-loop`, `react-state-snapshot`, `react-render-model` 네 노트다. 나머지 45개 노트와 질문 197개의 본문은 이 작업에서 다시 쓰지 않았다. 전체 노트의 읽기 폭·글자 크기·문단 간격과 실습 연결 위치는 공통 개선한다. `reading-guides.ts`는 문단 제목·사전 지식·기본/심화 경계만 담으며 본문 원본은 JSON이다. SQLite는 같은 JSON에서 다시 생성한다.
