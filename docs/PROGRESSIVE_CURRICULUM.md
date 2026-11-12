# 단계별 학습 경로

2026-11-11 · T32 · 로컬 검토 구현

## 목적과 경계

기술별 목록에 심화 설명만 나열하던 흐름을 시작하기 → 기초 익히기 → 원리 이해하기 → 설계에 적용하기로 연결한다. 순서는 추천이며 학습 잠금이나 완료 판정은 없다. JavaScript 심화를 모두 끝내야 React를 시작하는 구조가 아니다. 각 기술의 시작 전 지식과 다음 기술을 배워도 될 기준을 별도로 안내한다.

기존 질문 197개와 개념 노트 49개의 ID·본문·공식 참고 링크를 보존한다. 여러 개념을 묶은 기존 노트는 원리·심화 참고 자료로 두고, 그 앞에 독립적인 기초 학습 43개를 추가한다. 새 노트는 짧은 설명 세 문단, 직접 작성한 예제, 주의점, 확인 질문·힌트·예시 답변으로 구성한다. 각 단계의 과제는 학습자가 자신의 환경에서 수행하는 연습이며 자동 채점이나 실습 저장을 제공한다고 표시하지 않는다.

## 범위

| 주제 | 새 노트 | 연결 방식 |
| --- | ---: | --- |
| HTML | 4 | 첫 문서 → 콘텐츠·링크·이미지·폼 → 기존 의미/DOM·로딩 원리 |
| CSS | 4 | 첫 규칙 → 선택자·여백·배치 → 기존 박스·캐스케이드·반응형·비용 |
| JavaScript | 13 | 첫 실행 → 값·분기·반복·함수·배열·객체·콜백·변환·DOM·모듈·비동기 → 기존 원리와 실제 실험 |
| TypeScript | 4 | 검사 역할 → 함수·객체·유니온 → 기존 모델링·제네릭·설정 |
| React | 5 | 첫 컴포넌트 → props·목록·이벤트/상태·입력 → 기존 렌더·상태·Effect·설계 |
| Next.js | 8 | 소개 → 페이지·레이아웃·이동·경계·조회 → Hydration/Streaming·캐시 → 변경·권한 경계 |
| 보충 CS 5개 주제 | 5 | 네트워크·브라우저·설계·운영체제·알고리즘의 시작 노트에서 기존 자료로 연결 |

Next.js는 16 App Router 기준 읽기 학습이다. 설정별 캐시 동작을 하나의 기본값으로 일반화하지 않는다. 노트의 Next.js·React 예제를 실행하려면 별도 해당 환경이 필요하다. 기존 6개 브라우저 실습과 5개 설계 상황은 별도로 연결한다. 새로운 서버·API·자유 코드 실행 환경을 만들지 않는다. 보충 CS는 해당 분야를 완주하는 전공 과정이 아니다.

## 콘텐츠와 탐색 계약

- `src/content/knowledge/foundations.json`: 독자 집필한 노트 본문. 기존 8개 콘텐츠 카테고리를 유지하며 Next.js 노트의 원본 카테고리는 frontend-engineering이다.
- `src/content/learning/curriculum-data.json`: 11개 기술 주제별 선수 안내·추천 순서·단계 목표·개념/실습/상황 ID·과제와 자기 점검 기준.
- `subjects.ts`는 단계별 순서에서 노트 목록을 얻고 기존 분류 URL도 해석한다. `curriculumPosition`은 주제 안의 이전/다음 노트를 계산하며 마지막 노트는 적용 단계로 연결한다.
- 모든 노트는 정확히 한 주제의 한 단계에 속한다. 연결 대상이 실제 존재하는지 TypeScript·콘텐츠 검증 양쪽에서 확인한다.
- SQLite는 같은 본문을 포함하고 `metadata.curriculum`에 전체 학습 경로를 보존한다. 테이블 스키마는 바꾸지 않는다.
- 읽기 노트와 실제 실행·측정의 차이는 기존 경계를 유지한다. 기초 노트에 연결 면접 질문이 없으면 빈 질문 영역을 만들지 않는다.

## 참고 기준

학습 순서는 [MDN 학습 과정](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting), [JavaScript.info 목차](https://javascript.info/), [roadmap.sh](https://roadmap.sh/javascript), [한입 리액트의 공개 커리큘럼](https://www.inflearn.com/course/한입-리액트)을 비교했다. 강의 본문·유료 자료·예제 코드는 복제하지 않는다.

새 설명과 예제는 MDN·React·TypeScript·Next.js·OSTEP의 공식 자료를 근거로 직접 작성했으며 노트마다 해당 참고 링크를 둔다. React는 확인한 한국어 본문을 사용한다. 새 HTML 기초·변수·TypeScript 일상 타입도 한국어 본문을 확인한 링크를 우선한다. 나머지는 확인한 영문 원문을 유지하고 표시한다. 특정 문서의 공식 정답이나 MIT 라이선스 콘텐츠라고 주장하지 않는다.

참고 학습 구조: [React UI 표현](https://ko.react.dev/learn/describing-the-ui), [상호작용](https://ko.react.dev/learn/adding-interactivity), [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro), [Next.js React Foundations](https://nextjs.org/learn/react-foundations), [Next.js 대시보드 과정](https://nextjs.org/learn/dashboard-app).

## T33: 본문 노출과 이동 정리

단계 목록은 모두 기본 노출하며 원리 단계는 제목 중심의 간결한 목록으로 표시한다. 기술별 목록의 개별 질문 아코디언을 없애고 개념 페이지에서 질문 세 개의 핵심 답변을 바로 읽는다. 더 많은 질문만 한 번 접어 둔다. 과제의 점검 기준, 본문의 심화 설명, 자기 설명의 단서, 공식 참고자료는 기본 노출한다. 예시 답변은 먼저 생각할 기회를 위해 한 번만 열도록 한다. 같은 실습 URL로 연결되는 중복 링크를 합치고 실습·설계 상황·관련 개념은 역할이 보이는 카드/목록으로 제공한다. 무거운 비교 실행·원본 코드·측정 기록 상세의 선택적 로딩 경계는 유지한다.
