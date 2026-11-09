# Frontend Performance Lab

대용량 데이터 대시보드에서 브라우저와 React의 성능 문제를 재현하고, 구현 전략을 비교하며, 측정 근거를 공개하는 프론트엔드 실험실입니다.

현재 단계는 **데이터·대시보드 구현(T01~T07)**입니다. 홈과 이벤트 탐색 화면을 실행할 수 있으며, 실행 전략 비교·측정·기록 기능은 후속 작업입니다.

- [제품 요구사항 문서(PRD)](docs/PRD.md)
- [구체적인 구현 투두와 담당 배정](docs/IMPLEMENTATION_TODOS.md)
- [에이전트 작업 규칙](AGENTS.md)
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

`typecheck`는 Next.js 경로 타입을 먼저 생성하므로 깨끗한 checkout에서도 실행할 수 있습니다. E2E는 build 이후 포트 3100의 별도 production 서버를 자동 시작·종료합니다. Linux에서는 `npx playwright install --with-deps chromium`을 사용합니다. 단위 검증은 공유 타입·데이터 결정성/범위·공통 계산·준비 Worker 수명주기·URL 계약 24건입니다. E2E 10건은 홈·키보드 진입·모바일 너비·404 복귀·데이터 준비/탐색·실패 후 재시도·URL 복원을 검증합니다. 실패 trace와 스크린샷은 로컬 `test-results/`에 보존하며 성능 절대 시간을 통과 기준으로 사용하지 않습니다.

공유 계약은 `src/lib/dataset/types.ts`, `src/lib/runs/types.ts`, `src/workers/protocol.ts`에 있습니다. 미지원 측정값은 `null`과 사유로 표현하고, Worker cold/warm과 메인 스레드 전략을 타입으로 구분합니다. 준비 Worker와 응답 검증을 구현했으며, 정렬 Worker와 실제 전략 실행은 후속 작업입니다.

설치 시 `npm audit`에서 개발 도구의 minimatch 전이 의존성 관련 moderate 8건이 보고됩니다. `npm audit --omit=dev`는 0건이며, lint 도구의 major 강제 변경은 적용하지 않았습니다. 배포·실제 성능 측정·블로그 글 발행은 아직 수행하지 않았습니다.

## 데이터 탐색

홈의 **데이터 탐색 시작** 또는 `/experiments/main-thread`에서 사용할 수 있습니다.

- 기본 1만 건, seed 42. 규모·seed·검색·유형·정렬을 변경한 뒤 **조건 적용**을 누릅니다.
- `mulberry32-v1` 생성기는 기준 시각 2025-01-01 UTC, seed는 0~4294967295 정수를 사용합니다. 알고리즘·필드 생성 순서·값 범위를 변경하면 생성기 버전을 올립니다.
- 생성은 준비용 Worker에서 수행하며, 완료·실패·타임아웃·조건 변경·페이지 이탈 시 Worker를 종료합니다. 실패 시 같은 조건으로 재시도할 수 있습니다.
- 100만 건은 공유 링크로 들어와도 **100만 건 준비 시작**을 한 번 더 선택해야 합니다. 데이터 준비·전달에는 큰 메모리가 필요합니다.
- 사용자 ID 부분 검색과 유형 필터를 함께 적용합니다. 집계는 전체 필터 결과를 기준으로 하며, 테이블은 페이지당 100행만 렌더링합니다. 숫자 정렬의 동률은 ID 오름차순입니다.
- **현재 조건 링크 복사** 또는 **조건 공유 링크**로 조건을 공유합니다. 새로고침·뒤로/앞으로 이동도 조건을 복원합니다. 잘못된 옵션은 기본값을 사용하고 원본 이벤트·결과는 URL에 넣지 않습니다.
- 실행 전략은 URL에 선택값만 보관합니다. 현재 탐색의 필터·정렬은 메인 스레드에서 수행하며 측정 결과로 기록하지 않습니다. 실행·측정 비교는 T08 이후입니다.

## 블로그 연계

Lab은 실행 코드와 측정 근거를 제공하고, 분석 글은 [Fanta Jin 블로그](https://www.fantajin.com)의 기존 Obsidian → MDX 발행 흐름으로 관리합니다. 실험과 글을 양방향으로 연결하며, 원본 결과와 코드 버전을 함께 남깁니다. 단계별 범위는 PRD 13절을 참고하세요.

원격 GitHub Actions CI는 사용자 요청으로 일시 제거했습니다. 로컬 검증 명령과 테스트는 유지하며, 다시 활성화하기 전까지 PR에서 실제 실행한 검증 결과를 기록합니다.
