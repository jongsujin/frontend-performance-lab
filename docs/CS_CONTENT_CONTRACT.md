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
  selfCheck?: { hint: string; keyPoints: string[]; exampleAnswer: string }; // 작성한 노트에만 제공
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


## T27: 선택적 자기 설명 가이드와 검토 범위

`selfCheck`는 질문과 연결한 힌트·핵심 포인트 2개 이상·예시 답변을 직접 집필한 경우에만 넣는다. 화면은 키보드로 펼칠 수 있는 두 details로 힌트와 예시를 분리한다. 이 답변은 자동 채점이나 실제 실험 결과가 아니다. 미작성 노트에는 빈 정답 영역을 표시하지 않는다.

이번 범위는 `js-scope`, `ts-generics`, `os-paging`, `fe-windowing`, `react-performance`와 T26 참조 노트 `js-promises`, `js-event-loop`, `react-state-snapshot`, `react-render-model`의 9개 가이드다. 전체 49개 노트의 답변 집필이나 전체 197문항의 사실 검토를 완료했다고 주장하지 않는다. `algo-structures`의 큰 개념 묶음 분리와 나머지 설명/연습 정리는 후속 작업이다.

SQLite 테이블 스키마는 유지한다. 선택적 가이드는 `metadata`의 `selfChecks` 키에 `{ conceptId: { hint, keyPoints, exampleAnswer } }` JSON으로 내보내며 원본 전체가 content hash에 반영된다. 예: `SELECT value FROM metadata WHERE key = 'selfChecks';`. 생성기 검증은 빈 힌트·답변·핵심 포인트를 거부하고 DB 테스트는 JSON 원본과 내보낸 가이드 전체의 동등성을 확인한다.

수정한 예제는 고정 높이 목록의 일부만 보이는 마지막 행, 모듈 범위 memo 자식과 부모 내부 useMemo, 실제 판별 union의 exhaustive switch, 공유/새 클로저 환경을 검증한다. LRU 기본 문제는 A B A C의 예제와 맞추며 FIFO 이상 현상의 미제공 반례를 기본 확인 문제로 요구하지 않는다.

## T28: 한국어 우선 공식 참고 자료

한국어 공식 문서가 확인되면 한국어를 기본 링크로 사용한다. HTTP GET으로 리다이렉트의 최종 URL과 본문 단락을 확인하며, 경로·탐색 메뉴만 한국어인 영문 본문이나 404를 번역 문서로 취급하지 않는다. `/en-US/`를 `/ko/`로 일괄 치환하지 않는다. React 학습 링크는 실제 한국어 문서 제목을 사용한다. 부분 번역에는 필요한 경우 ‘일부 영문’을 표시한다.

한국어 대응 문서가 없거나 확인되지 않은 경우, 또는 인용한 문서와 번역본의 판본·범위가 달라 동일 자료로 보기 어려운 경우에는 공식 원문을 유지하고 참고 자료 제목에 ‘영문’을 표시한다. RFC·Next.js·일부 MDN/TypeScript 및 대학 자료를 비공식 번역으로 대체하지 않는다. 한국어 문서의 fragment ID도 실제 존재하는지 확인한다. 대응 절을 찾지 못하면 깨진 영문 fragment를 남기는 대신 문서 본문으로 연결하고 변경 내역에 기록한다. 외부 번역은 나중에 갱신되거나 영문이 섞일 수 있으므로 언어 경로만으로 전체 번역·최신판 일치를 보장하지 않는다.

## T29: 개념 노트의 쉬운 설명 통일과 질문의 실전 면접 답변화 (2026-11-10)

개념 노트(`/notes/[concept]`)와 질문 상세(`/questions/[id]`)의 역할을 분리한다.
- **개념 노트 49개**: 처음 배우는 학습자도 따라올 수 있도록 현상·상황에서 출발해 개념 용어로 이어지는 친절한 경어체(`~합니다 / ~해요`)로 문체를 통일한다. 한 문단 안에서 평서형(`~다.`)과 경어체가 섞이지 않도록 하며, 마크다운 파서 없이 렌더링되는 일반 텍스트 필드에 불필요한 `**`·백틱 기호를 남기지 않는다. 실행 예제(`example.code`)와 참조 관계는 그대로 보존한다.
- **질문 197개**: 노트를 읽은 뒤 실제 면접이나 기술 대화에서 입으로 답할 수 있는 실전 답변 카드(`~입니다 / ~합니다`)로 작성한다. 두괄식 한 줄 결론 → 동작 원리와 실무적 의미 설명(2~3문장) → 꼬리질문 대비 판단 기준(`reasoning`) → 면접에서 자주 하는 실수(`pitfall`) 순서로 구성한다. 경험 문항(`kind: "experience"`)은 허위 경험이나 수치를 지어내지 않고 실제 경험을 구조화해 답하는 가이드로 제공한다.
- **목록 및 상세 화면**: `/notes`의 질문 목록 탭에서도 답변의 첫 문장 요약을 함께 미리 보여 주어 개념 목록과 정보 밀도를 맞추고, `/questions/[id]`의 섹션 제목을 면접 답변 흐름에 맞게 안내한다. SQLite 스냅샷은 변경된 JSON 원본에서 재생성해 해시와 내용을 일치시킨다.


## T30: 서비스 설계 판단과 요청 경쟁 실습

티켓팅·챗봇·결제·대시보드로 상황을 탐색한다. 기존 네 상황 ID를 보존하고 챗봇 네 장면 및 결제 확정 장면을 추가한다. 권장 선택은 주어진 요구사항에 대한 예시 답안이며 공식 모범답안이나 유일한 정답이 아니다. 모든 장면의 권장 선택 위치는 고정된 교대 순서로 분산한다.

신규 해설·요청 경쟁 모형은 이 프로젝트에서 직접 집필·구현했다. React useEffect의 응답 무시/정리, MDN AbortSignal의 취소 가능한 API·ReadableStream의 조각 경계·SSE, OWASP DOM XSS, Stripe 멱등 요청·웹훅·결제 후속 처리 공식 문서를 읽어 근거를 확인했다. 한국어 본문을 확인한 React·MDN 기본 문서는 한국어 링크를 제공하며, 한국어 AbortSignal에 없는 취소 API 상세 및 나머지 영문 참고 자료는 영문으로 표시한다. 외부 구현·문서 본문을 복제하거나 새 오픈소스 코드를 편입하지 않았으므로 외부 코드의 MIT 라이선스를 이 콘텐츠 전체의 라이선스로 주장하지 않는다.

요청 경쟁 실습은 고정 좌석/지연과 브라우저 타이머를 사용하는 모의 네트워크다. 실제 서버·예약·결제·AI 호출·서버 취소 보장·시간 측정·RunRecord 저장은 제공하지 않는다. 화면의 실험과 읽기 전용 설계 판단을 구분한다. 초기화·조건 변경·화면 이탈은 대기 타이머를 취소하며, 오래된 완료 콜백은 실행 세대로 배제한다.

기존 자료의 출처 구조 점검: 197개 질문 중 195개는 sourceRefs가 있으며 빈 두 항목은 경험 답변 가이드다. 49개 개념 모두 references가 있다. MDN·React·TypeScript·RFC·도구 공식 문서 및 대학/원저자 자료를 포함한다. 이 점검은 참조 필드와 출처 도메인 및 관계 무결성 확인이며, 기존 197개 답안·49개 노트의 모든 문장을 현재 공식 문서와 다시 대조한 전수 사실 검증은 아니다. 이번 직접 본문 검증은 신규/변경된 서비스 설계 해설과 요청 경쟁 모형에 한정한다.

## T32: 기초부터 적용까지의 커리큘럼

`foundations.json`을 추가 source pack으로 사용한다. 기존 197문항·49개 노트는 보존하고 독자 집필 노트 43개를 추가하여 총 92개 노트를 제공한다. 11개 주제의 추천 학습 경로는 `src/content/learning/curriculum-data.json`에서 관리하고, JSON과 같은 경로를 SQLite `metadata.curriculum`에 내보낸다. 모든 개념의 단일 배치와 개념/실습/상황 연결을 검증한다. 원본 콘텐츠 카테고리 8개와 테이블 스키마는 유지한다. 상세 범위와 참고 출처는 `PROGRESSIVE_CURRICULUM.md`를 따른다.
