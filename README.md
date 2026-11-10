# Frontend Performance Lab

대용량 데이터 대시보드에서 브라우저와 React의 성능 문제를 재현하고, 구현 전략을 비교하며, 측정 근거를 공개하는 프론트엔드 실험실입니다.

현재 단계는 **메타데이터·재현 절차·기준 실행 확보(T01~T19)**입니다. 데이터 탐색·반복 비교·통계·실행 기록·내보내기와 원본 기준 실행을 제공합니다. 비공개 production 배포는 검증했으며, 공개 전환·블로그 발행은 아직 완료하지 않았습니다.

- [제품 요구사항 문서(PRD)](docs/PRD.md)
- [구체적인 구현 투두와 담당 배정](docs/IMPLEMENTATION_TODOS.md)
- [에이전트 작업 규칙](AGENTS.md)
- [Microtask 퀴즈와 단계별 해설 설계](docs/MICROTASK_QUIZ.md)
- 목표: 동작 원리 이해 → 병목 분석 → 설계 선택을 재현 가능한 실험으로 증명
- 첫 공개 범위: 이벤트 대시보드, 동기·Promise·Worker 비교, 실행 기록, 블로그 분석 글 연계
- 예정 기술: Next.js, React, TypeScript, Web Worker, IndexedDB

## 실험 원칙

1. 같은 seed와 데이터 규모로 입력을 재현합니다.
2. 데이터 준비와 실제 측정 구간을 구분합니다.
3. 처리 시간과 사용자 응답성을 별도로 해석합니다.
4. 개선 수치를 미리 가정하지 않고 원본 측정값과 한계를 공개합니다.
5. 자체 응답성 지표를 INP 같은 표준 지표로 표기하지 않습니다.

## 개발 순서

1. 데이터 생성기와 대시보드
2. 동기·Promise·Worker 실행 전략
3. 측정·실행 기록·내보내기
4. production 측정과 첫 기술 보고서
5. React 목록 렌더링 실험
6. Next.js 렌더링 전략 실험

세부 완료 기준과 제외 범위는 PRD를 따릅니다.

## 실행과 검증

Node **24.14.0**(`.nvmrc`), npm **11.9.0**을 사용합니다. 직접 의존성 버전과 `package-lock.json`을 고정합니다. Next.js 16.4.5·React 19.3.1·TypeScript 6.0.3을 사용하며, 설치 요구사항은 [Next.js 공식 문서](https://nextjs.org/docs/app/getting-started/installation)를 참고하세요.

```sh
npm ci
npm run dev
```

개발 홈: `http://localhost:3000`. production 실행과 로컬 검증:

```sh
npm run typecheck
npm run lint
npm run test -- --run
npm run build
npx playwright install chromium
npm run test:e2e
npm run start
```

`typecheck`는 Next.js 경로 타입을 먼저 생성하므로 깨끗한 checkout에서도 실행할 수 있습니다. E2E는 build 이후 포트 3100의 별도 production 서버를 자동 시작·종료합니다. Linux에서는 `npx playwright install --with-deps chromium`을 사용합니다. 단위 검증은 공유 타입·데이터 결정성/범위·공통 계산·준비 Worker 수명주기·URL 계약·퀴즈 예제 등 72건입니다. E2E 34건은 홈·키보드 진입·모바일 너비·404 복귀·데이터 준비/탐색·실패 후 재시도·URL 복원·전략 결과 일치·실행 중단/재실행·Long Tasks 미지원·Chrome trace를 검증합니다. 실패 trace와 스크린샷은 로컬 `test-results/`에 보존하며 성능 절대 시간을 통과 기준으로 사용하지 않습니다.

공유 계약은 `src/lib/dataset/types.ts`, `src/lib/runs/types.ts`, `src/workers/protocol.ts`에 있습니다. 미지원 측정값은 `null`과 사유로 표현하고, Worker cold/warm과 메인 스레드 전략을 타입으로 구분합니다. 준비 Worker와 응답 검증을 구현했으며, 정렬 Worker와 sync·microtask·Worker cold/warm 반복 실행도 같은 계약을 사용합니다.

설치 시 `npm audit`에서 개발 도구의 minimatch 전이 의존성 관련 moderate 8건이 보고됩니다. `npm audit --omit=dev`는 0건이며, lint 도구의 major 강제 변경은 적용하지 않았습니다. 규모별 10회 기준 실행을 확보했고 headless·자동화·단일 기기 한계를 원본과 함께 기록했습니다. 비공개 production 배포는 검증했지만 공개 전환·블로그 발행은 아직 완료하지 않았습니다. 자동화 수치를 일반 기기의 성능 순위나 입력 지연 개선율로 해석하지 않습니다.

## 데이터 탐색

홈의 **데이터 탐색 시작** 또는 `/experiments/main-thread`에서 사용할 수 있습니다.

- 기본 1만 건, seed 42. 규모·seed·검색·유형·정렬을 변경한 뒤 **데이터 준비하기**(비교) 또는 **탐색 조건 적용**(탐색)을 누릅니다.
- `mulberry32-v1` 생성기는 기준 시각 2025-01-01 UTC, seed는 0~4294967295 정수를 사용합니다. 알고리즘·필드 생성 순서·값 범위를 변경하면 생성기 버전을 올립니다.
- 생성은 준비용 Worker에서 수행하며, 완료·실패·타임아웃·조건 변경·페이지 이탈 시 Worker를 종료합니다. 실패 시 같은 조건으로 재시도할 수 있습니다.
- 100만 건은 공유 링크로 들어와도 **100만 건 준비 시작**을 한 번 더 선택해야 합니다. 데이터 준비·전달에는 큰 메모리가 필요합니다.
- 사용자 ID 부분 검색과 유형 필터를 함께 적용합니다. 집계는 전체 필터 결과를 기준으로 하며, 테이블은 페이지당 100행만 렌더링합니다. 숫자 정렬의 동률은 ID 오름차순입니다.
- **현재 조건 링크 복사** 또는 **조건 공유 링크**로 조건을 공유합니다. 새로고침·뒤로/앞으로 이동도 조건을 복원합니다. 잘못된 옵션은 기본값을 사용하고 원본 이벤트·결과는 URL에 넣지 않습니다.
- 공유할 전략은 URL에 선택값을 보관하며, 비교 실행은 네 조건을 모두 수행합니다. 현재 탐색의 필터·정렬은 메인 스레드에서 수행하며 측정 결과로 기록하지 않습니다. 실행 비교는 탐색과 분리된 아래 실행 패널에서 수행합니다.

## 반복 실행과 원본 계측

데이터 준비 완료 후 **정렬 비교하기**을 누르면 sync·Promise Microtask·Worker cold/warm을 각각 워밍업 1회 후 5회(선택 시 10회) 실행합니다. 전체 원본 이벤트를 같은 정렬 기준으로 비교하며, 검색·유형 필터는 비교 입력을 줄이지 않습니다.

실행 중 조건을 잠그고 중복 실행을 막습니다. Worker는 중단할 수 있고, 동기·Promise 계산은 메인 스레드를 점유하므로 중단 버튼에 즉시 반응하지 못할 수 있습니다. 완료 후 **원본 실행 기록 (ms)**에서 구간별 시간·지원 상태·환경·표본 순서·오염 사유를 확인합니다. 완료·실패·중단된 결과는 IndexedDB에 자동 저장합니다. 저장 실패 시 현재 결과를 유지하고 다운로드를 제공합니다.

Long Task는 메인 스레드 관측이며 Worker 내부 시간이나 TBT·INP가 아닙니다. 미지원은 null·사유로 표시하고, 워밍업·실패·중단·visibilitychange 표본은 유효 표본 수에서 제외합니다. 화면을 표본마다 갱신하지 않아 render는 미수집입니다. 중앙값·최소·최대·지표별 표본 수는 원본에서 재계산합니다. 독립 입력창과 메인 스레드 표시로 응답을 체험하며 동작 축소 설정을 따릅니다. 이 표시는 매 프레임 React 상태를 갱신하지 않으며, 체험 UI가 포함된 계측이라는 점을 실행 주의사항에 기록합니다.

구간 정의·환경 기록·trace 검증·한계는 [계측 계약](docs/MEASUREMENT_BOUNDARIES.md)을 참고하세요. Chrome trace E2E는 100만 건 전체 반복을 실행하므로 메모리와 시간이 필요합니다. 실행 기록과 trace는 로컬 `test-results/`에 생성하며 공개 baseline으로 사용하지 않습니다.

## 실행 기록과 내보내기

- `/runs`에서 새로고침 후 이력 조회·상세·개별 삭제·확인 후 전체 삭제를 할 수 있습니다. 두 기록을 선택하면 실험 버전·빌드·조건(cold/warm 포함)·환경·체험 주의 조건이 같은 경우에만 나란히 비교합니다. 미기록 환경 항목은 주의를 표시합니다.
- JSON은 전체 실행 메타데이터·지원/미수집 사유·원본 표본을 보존하고 요약을 재계산합니다. CSV는 표본별 행과 조건·환경·단위·지원 상태를 포함합니다. 사용자 문자열의 수식 시작을 작은따옴표로 처리하고 쉼표·따옴표·개행을 이스케이프합니다. 원문 값이 필요하면 JSON을 사용하세요.
- 현재 버전의 기록은 원본 이벤트 배열을 저장·내보내기에 넣지 않습니다. 스키마 v1 저장소는 새로 생성할 때 초기화하며, 알 수 없는 미래 기록/손상 기록은 원본을 보존하고 집계에서 제외합니다. 미지원 원본은 JSON으로 별도 다운로드할 수 있습니다. 더 새로운 DB 버전이면 초기화하지 않고 안내합니다.
- 저장소는 같은 origin의 현재 브라우저에만 있습니다. 브라우저 데이터 삭제나 저장소 정리로 사라질 수 있으므로 필요한 결과는 다운로드하세요. 자동 서버 업로드나 기기 동기화는 없습니다.

응답 체험을 추가한 현재 실험 버전은 `main-thread@1.1.0`입니다. 이전 `1.0.0` 기록은 보존하되 서로 같은 버전의 기준 결과로 합치지 않습니다. 저장소 의미와 CSV 처리는 [IndexedDB 명세](https://www.w3.org/TR/IndexedDB/)와 [OWASP CSV Injection](https://community.owasp.org/attacks/CSV_Injection)을 참고했습니다.

## 기준 실행과 배포 상태

- [실제 원본 기준 실행](https://github.com/jongsujin/frontend-performance-lab/tree/9f070b14918461f21e412f86f1ff814eb1e970da/results/main-thread/1.1.0/2026-11-09-mac17-2-chromium-personal): `main-thread@1.1.0`, 1만·10만·100만 건, 네 조건별 10회. 일반 유효 표본 120개와 별도 trace 표본 40개를 구분합니다. 실패/오염 없음, Python 독립 검산과 CSV 왕복·trace 대조 통과.
- [재현 절차](docs/EXPERIMENT_PROTOCOL.md), [글 발행 체크리스트](docs/BLOG_ARTICLE_CHECKLIST.md), [배포 기록](docs/HOSTING.md)을 제공합니다. 홈 메타데이터는 발행된 글만 `articles`에 넣으며 현재 글은 준비 중입니다.
- [Lab 비공개 production 배포](https://frontend-performance-lab-jongsujin.bubblytoad21.chatgpt.site)는 현재 본인만 접근합니다. 공개 데모로 안내하지 않습니다. 실제 배포에서 Worker·기록·새로고침·내보내기를 확인했으며 원격 CI는 재도입하지 않았습니다.
- 첫 공개 완료에는 배포 접근 범위 확정, 실제 Obsidian 원문 경로와 기존 블로그 발행 흐름, 공개 글과 Lab의 양방향 링크 확인이 남아 있습니다.

## 블로그 연계

Lab은 실행 코드와 측정 근거를 제공하고, 분석 글은 [Fanta Jin 블로그](https://www.fantajin.com)의 기존 Obsidian → MDX 발행 흐름으로 관리합니다. 실험과 글을 양방향으로 연결하며, 원본 결과와 코드 버전을 함께 남깁니다. 단계별 범위는 PRD 13절을 참고하세요.

원격 GitHub Actions CI는 사용자 요청으로 일시 제거했습니다. 로컬 검증 명령과 테스트는 유지하며, 다시 활성화하기 전까지 PR에서 실제 실행한 검증 결과를 기록합니다.

### CS 개념과 상황 학습

`/notes`에서 197개 질문과 49개 개념 노트를 검색하고, `/scenarios`에서 개념을 연결하는 상황 판단을 연습할 수 있습니다. 기존 데이터 성능 실험은 유지하며 관련 학습 화면에서 연결합니다. 외부 DB나 노션 동기화 없이 JSON 콘텐츠와 다운로드 가능한 SQLite 스냅샷을 사용합니다. 편집 방법과 범위는 [CS 지식 라이브러리 설계](docs/CS_KNOWLEDGE_LIBRARY.md)를 참고하세요.
