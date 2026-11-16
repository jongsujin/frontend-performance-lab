# Frontend Performance Lab — 구현 투두

작성일: 2026-11-09 · 기준: [PRD v1.1](PRD.md)

이 문서는 구현 순서와 작업 배정을 위한 실행 백로그다. T01~T19는 메타데이터·재현 절차·실제 기준 실행까지 확보했다. 비공개 production 배포는 검증했으나 공개 전환·블로그 발행·상호 링크·첫 공개 완료는 아직 미완료다. 개별 기능 착수 시 아래 범위를 작은 구현 단계로 풀고, 의미 있는 정확성 테스트부터 실행한다.

## 목표와 운영 방식

첫 공개 목표는 이벤트 대시보드에서 동기·Promise·Worker 정렬을 비교하고, 원본 측정값을 내보내며, fantajin-blog의 분석 글로 이어지는 흐름을 완성하는 것이다. React·Next.js·Graphics 확장은 첫 공개 뒤에 진행한다.

Sol이 설계·구현·통합의 주 담당이다. Terra와 옆 agy 세션은 명확한 입력·출력과 좁은 파일 범위가 있는 보조 작업에 사용한다. 토큰을 줄이려면 작업 요약·관련 파일·실행 명령만 전달하고, 역할이 겹치는 반복 리뷰나 모든 모델의 동시 실행을 피한다. 예상보다 설계 판단이 커지면 Sol에 반환한다.

각 작업은 다음 순서로 진행한다.

1. 선행 작업과 현재 브랜치·파일 변경 확인
2. 담당자 한 명과 소유 파일 지정
3. 계산·상태 전이 등 정확성 계약에 필요한 실패 테스트 실행
4. 작업 범위 구현 후 해당 검증 실행
5. Sol이 요구사항·통합 영향 검토
6. 체크박스 완료 및 증거 기록 후 커밋·PR

## 역할 배정표

| 담당 | 맡길 작업 | 맡기지 않을 작업 |
| --- | --- | --- |
| Sol | 기반 설정, 데이터 계약, Worker, 측정, 실행 상태, 통합·검증 | 모든 정적 문서 작업까지 직접 수행할 필요 없음 |
| Terra | 고정 계약의 통계·내보내기·URL 유틸, 작은 UI·접근성 수정 | 실험 의미·측정 구간·공유 계약의 독자 변경 |
| agy | 실험 안내, 보고서 초안 구조, UI 상태 확인, 재현 체크리스트 | 측정 전 결과 작성, 승인 화면 우회, 동시 공유 파일 수정 |

Terra·agy는 조건부 담당이다. 미가용 시 Sol이 진행하며, 모델을 바꾸기 위해 임의의 CLI 명령을 입력하지 않는다. 기존 agy 세션의 신뢰 승인 대기는 사용자가 해제해야 한다. 다른 프로젝트의 agy 세션을 대체 대상으로 사용하지 않는다.

## 예정 파일 경계

| 경로 | 책임 |
| --- | --- |
| `src/app/` | 홈·실험·기록 경로, 전역 레이아웃 |
| `src/features/event-dashboard/` | 검색·필터·페이지네이션·집계 UI |
| `src/features/experiment-runner/` | 실행 상태·전략·결과 표시 |
| `src/lib/dataset/` | 이벤트 타입·생성·정렬·필터 공통 함수 |
| `src/lib/measurement/` | 구간 측정·Long Task·통계 |
| `src/lib/storage/` | IndexedDB·마이그레이션 |
| `src/lib/runs/` | RunRecord 계약·내보내기 |
| `src/lib/url-state/` | URL 직렬화·검증 |
| `src/workers/` | 준비·정렬 Worker와 메시지 계약 |
| `src/experiments/` | 실험 정의·전략 어댑터 |
| `src/content/experiments/` | 요약·공개된 분석 글 링크 |
| `tests/e2e/` | 핵심 브라우저 흐름 |
| `results/` | 공개 기준 실행·원본 데이터·재현 설명 |

## Phase 0 — 개발 기반

### T01. 앱·도구 초기화 — Sol

선행: 없음. 파일: `package.json`, 단일 lockfile, `tsconfig.json`, `next.config.ts`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `.gitignore`.

- [x] 설치된 Node·패키지 관리자를 확인하고 호환되는 안정 버전의 Next.js·React·TypeScript 선택
- [x] 버전과 패키지 관리자를 고정하고 `src/app` 기반 앱 초기화
- [x] `dev`, `build`, `start`, `typecheck`, `lint`, `test`, `test:e2e` 명령 정의. lint는 선택한 Next.js 버전에서 지원하는 ESLint 실행 방식 사용
- [x] 전역 스타일·기본 메타데이터·오류 경계를 준비하고 README에 실제 실행 명령 기록

완료 기준: 깨끗한 설치 후 홈 실행 및 production build 성공. 검증: `npm run typecheck`, `npm run lint`, `npm run build`를 기본으로 사용하며 다른 관리자를 선택하면 이 문서의 모든 명령을 함께 변경한다.

### T02. 정확성·브라우저 검증 기반 — Sol

선행: T01. 파일: `vitest.config.ts`, `playwright.config.ts`, `.github/workflows/ci.yml`, `tests/e2e/home.spec.ts`.

- [x] Vitest와 Playwright를 설치하고 Node 계산 테스트와 실제 브라우저 흐름 분리
- [x] 홈 진입 smoke 검증을 실제 앱에서 실행
- [x] CI에 설치·타입·lint·단위 검증·build·핵심 E2E 추가
- [x] 실패 시 trace·스크린샷을 CI artifact로 보존하고 성능 절대 시간은 통과 기준에서 제외

완료 기준: 로컬과 CI의 검증 명령 일치. 검증: `npm run test -- --run`, `npm run test:e2e`.

## Phase 1 — 결정적 데이터와 대시보드

### T03. 이벤트·실행 결과 계약 — Sol

선행: T01. 파일: `src/lib/dataset/types.ts`, `src/lib/runs/types.ts`, `src/workers/protocol.ts`.

- [x] AnalyticsEvent의 id·userId·type·epoch ms·duration ms와 정렬 기준 정의
- [x] RunRecord의 스키마·실험 버전·빌드 커밋·환경·표본·지원 상태·오염 사유 정의
- [x] 전략 sync/microtask/worker, Worker cold/warm, 실행 상태와 구간별 ms 정의
- [x] Worker 요청·응답에 requestId, runId, 성공·실패 판별 필드 정의

완료 기준: 후속 작업이 동일 타입을 참조하고 미지원 수치는 null 및 사유로 표현. 검증: `npm run typecheck`.

### T04. seed 기반 생성기·공통 계산 — Sol

선행: T02, T03. 파일: `src/lib/dataset/generate.ts`, `operations.ts`, 각각의 `.test.ts`.

- [x] 고정 기준 시각·버전 있는 의사난수 생성기로 1만·10만·100만 건 생성
- [x] 동일 seed·count의 결정성, 고유 ID, 허용 범위 검증
- [x] 검색·유형 필터·집계·안정적인 동률 정렬 규칙 구현
- [x] 빈 입력과 원본 배열 보존 검증

완료 기준: 같은 조건은 같은 값·순서이며 전략에서 공통 정렬 함수를 사용할 수 있음. 검증: `npm run test -- --run src/lib/dataset`.

### T05. 데이터 준비 Worker — Sol

선행: T03, T04. 파일: `src/workers/prepare.worker.ts`, `src/features/event-dashboard/useDataset.ts` 및 수명주기 테스트.

- [x] 큰 데이터 생성과 준비 완료 메시지 처리
- [x] 규모·seed 변경 시 이전 Worker 종료 및 오래된 응답 무시
- [x] 준비·완료·실패 상태, 재시도와 언마운트 정리 구현
- [x] 기본 1만 건과 명시적인 100만 건 선택 제공

완료 기준: 데이터 준비가 핵심 측정 구간에 포함되지 않고 경로 이탈 시 Worker가 남지 않음. 검증: 수명주기 단위 검증과 production 앱에서 데이터 준비 확인.

### T06. 대시보드 — Sol, 고정 UI는 Terra 가능

선행: T04, T05. 파일: `src/features/event-dashboard/{Dashboard,Filters,EventTable,Pagination,Summary}.tsx`.

- [x] 검색·이벤트 유형 필터·시간 및 duration 정렬 연결
- [x] 페이지당 100행으로 제한하고 조건 변경 시 첫 페이지 이동
- [x] 전체 필터 결과 건수·유형별 집계와 현재 페이지 구분
- [x] 로딩·빈 결과·실패·재시도·큰 규모 안내 제공
- [x] 고유 id를 행 key로 사용하고 입력 label·초점·키보드 이동 확인

완료 기준: 표시 DOM이 전체 데이터 크기에 비례해 늘지 않고 요약이 필터 결과와 일치. 검증: 공통 계산 단위 검증 및 `tests/e2e/dashboard.spec.ts`.

### T07. URL 조건 복원 — Terra 가능, Sol 계약 검토

선행: T03, T06. 파일: `src/lib/url-state/{parse,serialize}.ts`, `.test.ts`, 대시보드 연결부.

- [x] 실험·규모·seed·전략·검색·필터·정렬 직렬화
- [x] 누락·알 수 없는 옵션·잘못된 수치에 안전한 기본값 적용
- [x] 새로고침·공유 링크·뒤로/앞으로 탐색 동작 검증
- [x] 원본 이벤트와 실행 결과는 URL에서 제외

완료 기준: 동일 링크가 동일 실험 조건을 복원. 검증: URL 왕복 단위 테스트와 `tests/e2e/url-state.spec.ts`.

## Phase 2 — 실행·측정 핵심

### T08. sync·microtask 전략 — Sol

선행: T03, T04. 파일: `src/experiments/main-thread/{sync,microtask}.ts`, 전략 테스트.

- [x] 같은 공통 정렬 함수와 동일 미정렬 입력 사용
- [x] Promise 콜백에서 실제 계산을 실행하는 microtask 전략 구현
- [x] 입력 복원·계산·결과 검증·화면 갱신 측정 구간 분리
- [x] 두 전략 결과의 항목·순서 일치 검증

완료 기준: 전략 차이가 데이터나 알고리즘 차이에서 나오지 않음. 검증: 전략 정확성 단위 테스트.

### T09. Worker 정렬·cold/warm — Sol

선행: T03, T04, T08. 파일: `src/workers/sort.worker.ts`, `src/experiments/main-thread/worker.ts` 및 테스트.

- [x] 객체 배열 structured clone 전송과 결과 반환 구현
- [x] cold 생성 직전→수신, warm postMessage 직전→수신을 각각 측정
- [x] Worker 내부 계산 duration을 별도 반환하고 절대 시각을 스레드 간 차감하지 않음
- [x] 요청 ID·오래된 응답·Worker 오류·30초 타임아웃·중단·종료 처리
- [x] Worker 결과가 sync 결과와 동일한지 실제 브라우저에서 검증

완료 기준: cold/warm 표본 구분 및 실패·중단 표본 제외. 검증: 어댑터 테스트와 `tests/e2e/worker.spec.ts`.

### T10. 계측·Long Task 관측 — Sol

선행: T02, T03, T08, T09. 파일: `src/lib/measurement/{timing,long-tasks,environment}.ts` 및 테스트.

- [x] 실행 ID별 고유 mark·measure와 종료 후 정리
- [x] Long Tasks 지원 확인 및 관측 구간과 겹치는 항목의 수집 규칙 명시
- [x] 관측 전달 완료 뒤 결과 확정; 준비·다른 실행 항목이 섞이지 않게 필터
- [x] 탭 가시성 전환을 오염 사유로 기록
- [x] 브라우저 정보·커밋 자동 기록, 기기·throttling·DevTools 조건 수동 입력

완료 기준: 미지원은 0으로 기록하지 않고 메인 스레드 관측을 Worker 계산으로 해석하지 않음. 검증: 구간·미지원·정리 테스트와 Chrome trace 대조.

### T11. 반복 실행 상태 머신 — Sol

선행: T08~T10. 파일: `src/features/experiment-runner/{machine,runner}.ts` 및 테스트.

- [x] idle→preparing→warming→running→collecting→completed와 failed/cancelled 전이 구현
- [x] 전략별 워밍업 1회·기본 측정 5회, 보고서용 10회 이상 설정
- [x] 전략 실행 순서를 반복마다 순환·교차하고 실제 순서 기록
- [x] 각 반복 입력 복원과 이전 상태 정리를 계측 밖에서 수행
- [x] 중복 실행·실행 중 옵션 변경 방지, 실패·오염·중단 표본 기본 집계 제외

완료 기준: 모든 종료 경로에서 자원 정리 및 다음 실행 가능. 검증: 상태 전이·반복 횟수·오염 제외·중단 테스트.

### T12. 통계·비교 — Terra 가능

선행: T03, T11. 파일: `src/lib/measurement/statistics.ts`, `.test.ts`, `src/features/experiment-runner/Results.tsx`.

- [x] 유효 표본의 중앙값·최소·최대·개수와 원본값 표시
- [x] 빈 표본·짝수 개수·null·실패·오염 표본 처리 검증
- [x] 계산·cold/warm 완료 시간·결과 반영을 다른 지표로 표시
- [x] 전송 부가 비용을 순수 복사 시간으로 표기하지 않고 종합 점수·p95 생성 제외

완료 기준: UI 수치가 원본값에서 재계산 가능. 검증: `npm run test -- --run src/lib/measurement/statistics.test.ts`.

### T13. 실험 화면 통합 — Sol

선행: T06, T07, T11, T12. 파일: `src/app/experiments/main-thread/page.tsx`, `src/features/experiment-runner/ExperimentPanel.tsx`, `ResponsivenessProbe.tsx`.

- [x] 문제·가설→조건→준비→실행→결과→해설 흐름 연결
- [x] 독립 입력창과 움직이는 표시로 응답 체험 제공
- [x] 실행 중 고빈도 React 갱신·차트 렌더링을 피하고 완료 후 결과 표시
- [x] Worker 취소와 메인 스레드 작업의 즉시 취소 불가를 정확히 안내
- [x] reduced motion, 작은 화면, 키보드 조작 확인

완료 기준: 세 전략을 같은 조건으로 실행·비교 가능. 검증: `tests/e2e/experiment.spec.ts`, production에서 입력·trace 관찰.

## Phase 3 — 기록·콘텐츠·첫 공개

### T14. IndexedDB 실행 이력 — Sol

선행: T03, T11. 파일: `src/lib/storage/{database,runs}.ts` 및 테스트.

- [x] 스키마 버전·저장·조회·개별/전체 삭제 구현
- [x] 저장에는 RunRecord만 포함하고 원본 이벤트 제외
- [x] 저장 실패·용량 부족 시 메모리 결과를 보존하고 다운로드 제공
- [x] 알 수 없는 미래 버전은 원본 보존·안내 후 집계에서 제외; 파괴적 초기화 금지

완료 기준: 새로고침 후 이력 유지 및 실패 시 결과 손실 방지. 검증: 저장 단위·통합 검증과 실제 브라우저 새로고침.

### T15. JSON·CSV 내보내기 — Terra 가능

선행: T03, T12. 파일: `src/lib/runs/{export-json,export-csv}.ts`, 각각의 테스트.

- [x] JSON에 메타데이터·표본·단위·미지원 사유 보존
- [x] CSV는 반복 실행별 행, 커밋·조건·단위 포함
- [x] 쉼표·따옴표·개행 이스케이프 및 사용자 입력의 수식 해석 방지
- [x] 다운로드 후 Object URL 정리, 원본 이벤트 제외

완료 기준: JSON 재파싱과 CSV 특수문자 사례 통과. 검증: 내보내기 단위 검증과 브라우저 다운로드 내용 확인.

### T16. 기록 페이지 — Terra 가능, 통합은 Sol

선행: T12, T14, T15. 파일: `src/app/runs/page.tsx`, `src/features/experiment-runner/RunHistory.tsx`.

- [x] 이력 목록·상세·동일 조건 비교·삭제·다운로드 연결
- [x] 다른 환경·버전·cold/warm 결과의 차이를 명시
- [x] 빈 상태·저장 실패·미지원 값 처리

완료 기준: 결과를 기록→새로고침→비교→내보내기 가능. 검증: `tests/e2e/runs.spec.ts`.

### T17. 홈·블로그 링크 메타데이터 — Terra 또는 agy 가능

선행: T03, T13. 파일: `src/app/page.tsx`, `src/content/experiments/main-thread.ts`.

- [x] 고정 experimentId·버전·제목·주제·실험 경로·articles 배열 정의
- [x] 홈에서 대표 실험과 공개된 분석 글로 이동
- [x] 미발행 articles는 준비 중 표시하고 URL을 추정하지 않음
- [x] 런타임 블로그 API 호출 없이 실험 동작

완료 기준: 블로그 미접속 상태에서도 실험 실행 가능. 검증: 홈→실험 탐색과 발행 전/후 표시 수동 확인.

### T18. 재현 안내·글 초안 틀 — agy 가능

선행: T10, T13, T15. 파일: `docs/EXPERIMENT_PROTOCOL.md`, `docs/BLOG_ARTICLE_CHECKLIST.md`.

- [x] production 실행, 브라우저·기기·DevTools·throttling·가시성 기록 절차 작성
- [x] 1만·10만·100만 건과 cold/warm의 반복 측정표 준비
- [x] 문제·가설·환경·원본·해석·한계·다음 질문의 글 구조 작성
- [x] 실제 데이터가 필요한 부분은 공개 전 완료 항목으로 두고 결과를 지어내지 않음

완료 기준: 다른 사람이 절차를 따라 같은 조건의 측정을 실행 가능. 검증: Sol이 문서대로 한 번 실행해 누락 확인.

### T19. 기준 실행·원본 증거 확보 — Sol

선행: T13, T15, T18. 파일: `results/main-thread/<실제 실험 버전>/<실제 baselineId>/`의 JSON·CSV·재현 README.

- [x] 고정 환경 production에서 전략별 10회 이상 실행
- [x] warm/cold·규모·순서·오염·실패·개별 원본값 기록
- [x] DevTools trace와 계측 구간을 대조하고 관측 한계 작성
- [x] 결과 파일 커밋과 영구 링크 확보. 큰 trace는 Release 첨부 후 정확한 URL 기록

완료 기준: 보고서 수치의 출처를 원본에서 추적 가능. 검증: 별도 재계산으로 중앙값과 표본 수 일치. 실제 버전·baselineId는 실행 시 확정하며 꺾쇠 경로를 그대로 생성하지 않는다.

### T20. fantajin-blog 분석 글·상호 링크 — Sol, 초안 정리는 agy 가능

선행: T17~T19. 대상: Obsidian의 기존 `Blog/Posts` 원문과 fantajin-blog의 기존 동기화 흐름. Lab 파일: `src/content/experiments/main-thread.ts`.

- [ ] 첫 글에서 Promise·Worker 결과와 처리 시간/응답성 차이 해석
- [ ] `Performance Lab`·Browser 주제 태그, 실험 조건 URL·코드 커밋·원본 데이터 링크 포함
- [ ] Obsidian 원문에서 작성하고 `sync:obsidian`으로 생성; 사용자 미완료 원문을 덮어쓰지 않음
- [ ] 블로그 build 검증, 실제 글 발행 후 확인한 URL을 articles에 등록
- [ ] 양쪽 링크와 원본 다운로드 확인

완료 기준: 발행된 글↔실행 가능한 실험이 연결됨. 블로그 변경은 별도 저장소·브랜치·PR로 분리하고, 발행 전 상태를 완료로 표시하지 않는다. DNS·배포 승인 같은 실제 외부 설정이 필요하면 해당 의존성을 명시한다.

### T21. 첫 공개 검증·배포 PR — Sol

선행: T01~T20. 파일: `README.md`, 필요한 배포 설정, 핵심 `tests/e2e/`.

- [ ] typecheck·lint·단위 검증·production build·핵심 E2E 실행
- [ ] Worker 오류·취소·탭 전환·스토리지 실패·미지원 시나리오 확인
- [ ] 실제 배포 URL에서 Worker asset·새로고침·기록·내보내기·블로그 링크 확인
- [ ] Lab 서브도메인은 설정된 경우에만 사용하고 미설정이면 실제 배포 URL 사용
- [ ] 변경 이유·사용 흐름·검증·증거·알려진 한계·남은 작업이 포함된 한국어 PR 작성

완료 기준: PRD 첫 공개 조건 충족. PR 생성과 병합·실제 공개 완료는 별도 상태로 기록한다.

## 후속 백로그 — MVP 완료 후 별도 설계

- [ ] E01 — Sol: 동일 데이터의 전체 목록·페이지네이션·가상화 비교. DOM 수·React·Layout 측정 분리
- [ ] E02 — Sol: memo·useMemo·Transition 비교. 단일 동기 계산과 업데이트 우선순위 차이 검증
- [ ] E03 — Sol: CSR·서버 렌더링·Streaming. 동일 지연·캐시·초회/재방문 조건 확보
- [ ] E04 — Terra/agy 가능: 글이 쌓인 후 블로그 Lab 메뉴·시리즈 목록·실험 카드. Post 타입·파서·Obsidian 전달 검증
- [ ] E05 — Sol: Layout Thrashing·메모리 누수와 Heap Snapshot 실험
- [ ] E06 — Sol: Three.js Mesh·Instancing 및 GPU 자원 정리 비교

## 의존관계와 분할 PR

```text
T01 → T02, T03 → T04 → T05 → T06 → T07
T03, T04 → T08 → T09 → T10 → T11 → T12 → T13
T03, T11 → T14; T03, T12 → T15; T14, T15 → T16
T13 → T17; T10, T13, T15 → T18 → T19 → T20 → T21
```

각 작업의 선행 목록이 축약 그래프보다 우선한다. 준비가 끝난 독립 작업만 병렬로 진행한다.

| PR | 범위 | 리뷰 초점 |
| --- | --- | --- |
| 1 | T01~T03 | 실행 기반·공유 계약 |
| 2 | T04~T07 | 결정성·준비 비용·대시보드 |
| 3 | T08~T11 | 동일 입력·측정 경계·Worker 정리 |
| 4 | T12~T16 | 통계·실험 체험·저장·내보내기 |
| 5 | T17~T19 | 탐색·재현 문서·실제 기준 결과 |
| 별도 블로그 PR | T20 블로그 원문·발행 변경 | 근거·내용·발행 링크 |
| 6 | T20 Lab 링크, T21 | 상호 연결·출시 검증 |

## 위임할 때 전달할 내용

```text
작업: T15 JSON·CSV 내보내기
담당: Terra
선행: T03·T12의 확정 타입과 테스트 통과
소유: src/lib/runs/export-json.ts, export-csv.ts 및 해당 테스트
제외: 공유 타입·package.json·lockfile·Worker·측정 코드
완료: 원본 메타데이터 보존, CSV 이스케이프/수식 방지, 이벤트 전체 제외
검증: npm run test -- --run src/lib/runs
보고: 변경 파일·실행 명령/결과·미해결 사항만 요약
```

## PR 제출 체크리스트

- [ ] 해당 작업 ID·완료 기준과 변경 파일이 일치
- [ ] 실제 실행한 검증 명령·결과를 기재
- [ ] 미구현·미배포·미측정 항목을 완료로 표현하지 않음
- [ ] 성능 주장에 환경·표본·코드 버전·원본 링크 포함
- [ ] 담당 모델·세션의 실제 작업만 기록
- [ ] 무관한 변경·민감 정보가 없는지 diff 확인
- [ ] 원격 브랜치에 커밋이 올라갔고 PR URL 확인

## 구현 증거 — T01~T03 (2026-11-09)

- T01: Node 24.14.0·npm 11.9.0 확인, Next.js 16.4.5·React 19.3.1·TypeScript 6.0.3 고정. 홈·오류 경계·404·반응형 스타일과 7개 실행 명령 추가.
- T02: Vitest 공유 타입 계약 3건, production Chromium E2E 3건(홈·키보드·모바일·404), GitHub Actions 동일 검증 및 실패 artifact 설정. 원격 CI는 계정 billing lock으로 job 시작 전 차단되었다([실행 기록](https://github.com/jongsujin/frontend-performance-lab/actions/runs/42548341742)). CI 통과를 주장하지 않으며, 계정 문제 해결 후 재실행이 필요하다.
- T03: 이벤트 단위·동률 정렬 기준, RunRecord v1·지원 상태·오염·구간별 ms, Worker 요청/실행 ID·성공/실패 계약 추가. 실제 계산과 Worker 실행은 후속 작업이다.
- 검증: `npm ci`, `npm run typecheck`, `npm run lint`, `npm run test -- --run`, `npm run build`, `npm run test:e2e`, `git diff --check`. desktop 1280px·mobile 390px 스크린샷도 확인.
- agy: 기존 옆 세션에 읽기 전용 T01~T03 누락 검토를 배정했고, 미지원·오염 모델링, Worker 식별자, 구간 분리, CI artifact, 오류 경계 요구사항을 확인했다. 코드 작성은 Sol이 담당했다.
- 다음 구현 PR: T04~T07 결정적 데이터·준비 Worker·대시보드·URL 상태. 실제 측정값·배포·발행 링크는 아직 없다.

## 구현 증거 — T04~T07 (2026-11-09)

- T04: `mulberry32-v1` 고정 생성기·epoch ms 기준 시각·uint32 seed·1만/10만/100만 건, 사용자 검색·유형 필터·전체 집계·숫자 정렬과 ID 동률 규칙 구현. 원본 배열을 보존한다.
- T05: 준비 전용 Worker와 요청/실행 ID 검사, 응답 검증, 오류·30초 타임아웃·재시도·조건 변경/언마운트 정리 구현. 100만 건은 URL로 복원해도 명시적 시작을 요구한다.
- T06: `/experiments/main-thread`에서 조건 적용·전체 결과 집계·100행 페이지·빈 결과·실패/재시도 제공. 모바일 테이블 내부 스크롤과 키보드 초점 확인.
- T07: 실험·생성기 버전·규모·seed·전략·검색·유형·정렬의 URL 왕복, 입력 유효성·기본값·공유 링크·새로고침·뒤로/앞으로 복원 구현. 이벤트 배열·실행 결과는 URL에 포함하지 않는다.
- 검증: `npm run typecheck`, `npm run lint`, `npm run test -- --run`(24건), `npm run build`, `npm run test:e2e`(production Chromium 10건), `git diff --check` 통과. 실제 브라우저에서 1만/10만/100만 건 준비와 최대 100행, 실패 후 재시도, 원본 계산과 결과/집계 일치 확인. desktop 1280px·mobile 390px 화면 확인.
- 이 단계의 필터·정렬은 탐색 기능이며 성능 측정값을 수집하지 않는다. 전략 선택은 조건만 보존하며 실제 실행은 미구현이다. 다음 구현 단위는 T08~T11(전략·Worker 정렬·계측·반복 실행)이다.
- 원격 CI [실행 #42549107415](https://github.com/jongsujin/frontend-performance-lab/actions/runs/42549107415)는 동일한 GitHub 계정 billing lock으로 job 시작 전 차단되었다. 로컬 통과와 원격 통과를 구분하며, 코드 검증 실패로 해석하지 않는다.

## 운영 변경 — 원격 CI 일시 제거 (2026-11-09)

사용자 요청으로 `.github/workflows/ci.yml`을 제거했다. T02의 기존 CI 구성/실행 기록은 과거 증거이며 현재 원격 CI는 운영하지 않는다. 타입·lint·단위·production build·브라우저 검증은 로컬에서 유지하고 PR에 실행 결과를 기록한다. 재도입은 별도 작업이다.

## 구현 증거 — T08~T11 (2026-11-09)

- T08: 같은 `sortEvents`와 동일 복원 입력을 사용하는 sync·Promise 반응 콜백 계산 구현. 전체 결과의 모든 필드를 검증한다. 복원·계산·완료·검증·선택적 render 콜백 구간을 분리하고, 현재 UI의 표본별 render는 null·미수집 사유로 남긴다.
- T09: 실제 모듈 정렬 Worker·structured clone 요청/반환·ready handshake·cold/warm·두 ID 검사·오류·합산 30초 cold 제한·중단·종료 구현. warm Worker는 한 실행 안에서 재사용하고 실행 종료 시 종료한다.
- T10: 실행/표본 고유 User Timing, 구간별 정리, 지원 여부·지연 관측 전달·구간 겹침·visibilitychange 오염 기록 구현. 브라우저·커밋/dirty·빌드 모드 자동 기록과 기기·OS·throttling·DevTools·캐시 수동 기록 제공. 실제 production Chromium 100만 건 실행의 User Timing duration 및 Long Task를 Chrome trace의 메인 스레드 task와 대조했다. 구간·한계는 `docs/MEASUREMENT_BOUNDARIES.md`에 명시했다.
- T11: 상태 전이·전략별 워밍업 1회·기본 5회/보고서용 10회·순환 실행 순서·조건 스냅샷·중복/옵션 변경 방지·실패/중단/오염 표본 제외·모든 종료 경로 정리 구현. 같은 화면에서 중단 후 재실행 가능.
- 로컬 검증: `npm run typecheck`, `npm run lint`, `npm run test -- --run`(51건), `npm run build`, `npm run test:e2e`(16건), `git diff --check`. 최종 결과는 PR에 함께 기록한다. 원격 CI는 PR #4에서 제거했다.
- 현재 UI는 원본 JSON 확인까지 제공한다. 통계/비교 화면(T12)·응답 체험/완성 UI(T13)·저장/내보내기·공개 baseline은 다음 작업이며, 자동화 trace를 공개 성능 결과로 제시하지 않는다.

## 구현 증거 — T12~T16 (2026-11-09)

- T12: 유효 원본 표본에서 중앙값·최소·최대·지표별 개수 재계산. 빈 입력·짝수/홀수·null/미지원·실패/중단/오염·cold/warm 분리 검증. 통계·원본 표본 표 제공, p95/종합 점수 없음.
- T13: 문제/가설·조건·준비·독립 입력창/메인 스레드 frame 표시·결과·해석 연결. frame 표시는 DOM ref를 사용하고 reduced-motion을 존중하며 실행 중 결과 표는 갱신하지 않음. 체험 UI 영향과 시작 motion 설정을 주의사항에 남기고 실험 버전을 `1.1.0`으로 올림. 키보드·390px 화면 확인.
- T14: IndexedDB v1 생성·transaction 완료 후 저장 성공 처리·조회/삭제, 런타임 스키마 검사·허용 필드 projection 구현. 원본 이벤트 제외. 저장 실패 시 메모리 결과·다운로드 보존, 미래/손상 기록 원본 보존·집계 제외·미지원 원본 다운로드·새 DB 버전 비파괴 처리.
- T15: 메타데이터·원본값·지원 사유를 가진 JSON, 표본별 조건/환경/단위 CSV, 쉼표/따옴표/개행 이스케이프·문자열 수식 방지·Object URL 정리 구현.
- T16: `/runs` 목록·상세·동일 조건 두 기록 비교·개별/전체 삭제·다운로드 제공. 버전/커밋/조건/환경/주의 조건이 다르면 비교 제한하고, 미기록/빈 상태/오류 안내.
- 검증: `npm ci`, `npm run typecheck`, `npm run lint`, `npm run test -- --run`(62건), `npm run build`, `npm run test:e2e`(22건), `git diff --check`. production Chromium에서 저장→새로고침→비교→JSON/CSV→삭제, 저장소 실패 복구, 미래 기록 보존, 응답 체험·동작 축소·모바일·키보드 및 기존 100만 건 Chrome trace 회귀 확인. 실제 실행 완료 결과를 PR에 기록.
- `fake-indexeddb`는 저장소 transaction 정확성 테스트용 devDependency로만 추가. 원격 CI는 재도입하지 않음. 공개 기준 측정·보고서·배포는 아직 수행하지 않음.

## 구현 증거 — T17~T19 및 비공개 배포 (2026-11-09)

- T17: `src/content/experiments/main-thread.ts`에 고정 실험 ID·버전·제목·주제·경로·articles 계약을 두고 runner와 홈에서 사용한다. articles는 실제 미발행 상태로 비어 있으며 준비 중으로 표시한다. 런타임 블로그 API 호출 없이 실험이 동작한다.
- T18: `docs/EXPERIMENT_PROTOCOL.md`, `docs/BLOG_ARTICLE_CHECKLIST.md`, macOS 순차 수집 CLI와 독립 Python 검산을 추가했다. 문서대로 깨끗한 production 빌드에서 3개 규모와 별도 trace를 직접 실행했다.
- T19: 개인 계정 소스 `779dcc48e4b2c77378940ac6970e49b6a2e66433`에서 일반 표본 120개와 별도 진단 표본 40개 확보, 실패/오염 없음. 규모별 JSON·RFC4180 CSV·manifest·독립 검산·SHA-256을 커밋했다. 3.8MB 압축 trace는 개인 계정 Release asset에 첨부했고 URL·크기·해시를 manifest에 기록했다. 원본과 source 커밋은 보존되며 이전 이력의 측정값을 새 SHA로 재표기하지 않았다.
- 배포: 별도 개인 계정 작성자 소스에서 static export한 Sites owner-only production 배포가 성공했다. 실제 URL에서 홈·직접 경로·Worker 네 조건의 결과 일치·IndexedDB·새로고침·JSON/CSV 다운로드를 검증했다. 공개 접근과 발행 글은 아직 없으므로 T20~T21 전체 완료로 표시하지 않는다.
- 계정: 이 저장소는 `jongsujin`의 local Git 작성자/인증을 고정한다. 승인된 main 이력 정리에서 코드 트리는 보존했으며, 이후 소스·Release·배포 원본 작성자도 개인 계정으로 확인했다.
- 남은 의존성: Obsidian `Blog/Posts` 설정 경로가 현재 존재하지 않아 실제 원문 경로 확인 대기. 블로그 초안은 로컬 검토 상태이며 기존 MDX를 직접 변경하지 않았다. 배포는 공개 범위 선택 대기.

## UI 개선 — 실행 중심 대시보드 (2026-11-09)

- T07/T12/T13/T16의 화면을 쿨그레이·화이트·블루 테마로 통일하고 홈·기록에도 적용했다.
- 실행 비교/데이터 탐색을 분리했다. 화면 전환은 실행기를 unmount하지 않으므로 진행 중 실행과 완료 결과를 보존하며, 실행 중 조건 변경 잠금을 유지한다.
- 실행 버튼·반복 횟수·상태를 상단에 배치하고 기기·OS·캐시 수동 기록과 재현 설정, 측정 방법은 펼침 패널로 이동했다.
- 결과의 계산/완료 중앙값 막대 차트는 기존 유효 원본 통계에서 계산한다. ms·표본 수·상세 범위·미수집 사유를 유지하고 점수나 새로운 응답성 지표는 도입하지 않는다. 차트는 실행 완료 후에만 표시한다.
- 기존 baseline 원본·trace·측정 구간·실험 버전은 변경하지 않는다. 새 UI 실행은 새 빌드 커밋으로 식별되므로 기존 공개 기준 결과와 동일 조건으로 합치지 않는다.
- 기준 수집 CLI는 접힌 측정 환경 패널을 열고 기존 수동 환경을 기록하도록 갱신했다. 새 기준 성능 데이터나 발행 글은 이 작업에 포함하지 않는다.
- 검증: `npm run typecheck`, `npm run lint`, `npm run test -- --run`(62건), `npm run build`, `npm run test:e2e`(22건), `git diff --check` 통과. PC 1440×1000에서 실행 버튼 y≈588px, 모바일 390px에서 가로 넘침 없음. 차트 지표 전환값을 원본 통계와 대조하고 화면 전환 후 runId 보존을 확인했다. 이 위치값은 UI 배치 확인이며 성능 측정값이 아니다.
- 배포: 새 UI의 owner-only production 갱신 성공. 실제 URL에서 24개 표본의 결과 일치·차트 지표 전환·화면 전환 후 결과 보존·모바일·저장/새로고침·JSON/CSV를 확인했다. 최신 source/version/deployment와 근거는 `docs/HOSTING.md`에 기록한다.

## T22. CS 카테고리와 소주제별 학습 흐름 (2026-11-09)

사용자 요청으로 주 진입점을 CS 개념으로 개정했다. 관련 범위: T07·T12·T13·T14·T15·T16. 모델·경계·호환성은 `docs/LEARNING_MODEL.md`를 따른다.

- [x] 5개 CS 카테고리와 소주제 목록. 실행 가능한 4개 소주제와 준비 중인 소주제를 구분
- [x] 질문·학습 목표·선택적 예상 → 조건 → 실험·관찰 → 결과·원리 → 조건 변경·다음 소주제
- [x] 소주제별 실제 targets 분리, 실행 중 현재 조건·워밍업/측정 회차 안내
- [x] 유효 원본 관측과 개념 해석 구분. 실패/중단/미지원/오염·빈 표본에서 잘못된 결론 방지
- [x] 소주제·해설 버전·예상 snapshot을 기록·저장·JSON/CSV·이력에서 보존. 기존 기록 호환
- [x] 같은 소주제·seed·정렬·필터를 보존하는 규모 변경 링크. 기존 100만 건 확인 유지
- [x] 기존 전체 네 전략 비교 경로와 1.1.0 기준 결과 보존. 새 실험 버전은 1.2.0으로 구분

새 기준 성능 측정·React/Next.js 응용 실험·블로그 발행(T20)·공개 범위 전환(T21)은 포함하지 않는다.
- 검증: `npm run typecheck`, `npm run lint`, `npm run test -- --run`(70건), `npm run build`, `npm run test:e2e`(27건), `git diff --check` 통과. 새 학습 경로 4개와 카테고리 5개를 정적으로 생성했다. 실제 Worker 정렬 일치·예상/해석·조건 링크·저장/다운로드·이력 복원·미지원/오염 처리·100만 건 trace 대조와 390px 화면을 확인했다.
- 마지막 화면·안내 수정 후 `npm run test:e2e -- tests/e2e/learning.spec.ts tests/e2e/runs.spec.ts`(9건) 재검증 통과. owner-only production 갱신 후 실제 URL에서 Microtask 12개/Worker 18개 표본의 정렬 일치, 전체 학습 여정·기록·내보내기·모바일을 확인했다. 배포 ID와 source는 `docs/HOSTING.md`에 기록한다.

## T23. 개념 우선 학습과 적용 질문 (2026-11-10)

선행: T22. 범위: 기존 네 소주제의 콘텐츠·학습 UI·탐색 안내. 같은 정렬 실행기의 서로 다른 학습 관점이며 새 알고리즘 실험을 추가하지 않는다.

- [x] 네 소주제 모두 실행 전에 개념 설명 2문단·구체적 예시 제공
- [x] 상황별 바꾸는 것·같게 두는 것·관찰 근거를 분리하고 기존 선택적 예상 유지
- [x] 개념·상황·실행 단계 이동에 키보드 초점 제공. 데이터 탐색에서 실행 단계로 이동하면 비교 화면 복귀, 실행기와 현재 결과 유지
- [x] 기존 실제 실행·원본 기반 결과·미지원/실패/오염 처리·예상/저장/내보내기/이력 유지
- [x] 결과 뒤 소주제별 다른 상황 적용 질문·선택별 피드백·다시 풀기 제공. 정답 선택은 실행 조건이 아니며 연습 답은 RunRecord에 저장하지 않음
- [x] 같은 조건 재실행 이동·규모 변경·개념 복습·다음 소주제 경로 제공

검증: `npm run typecheck`, `npm run lint`, `npm run test -- --run`(70건), `npm run build`, `npm run test:e2e -- tests/e2e/learning.spec.ts tests/e2e/learning-journey.spec.ts`(production Chromium 11건), `git diff --check` 통과. 신규 E2E는 네 소주제 각각 홈→카테고리→개념/상황→예상 없이 실제 정렬 실행→적용 질문 오답/정답 피드백→초기화→탐색/학습 단계 전환 시 runId 보존→규모 변경을 확인한다. 동일 소주제의 이력 상세/비교 세 영역에서 질문 답의 독립성도 검증했다. 데스크톱 및 390px 전체 화면 스크린샷을 확인했고 가로 넘침이 없었다.

경계: 데이터 기본 자동 준비·100만 건 명시적 준비·실행 targets·측정/저장 계약·실험 및 해설 버전은 유지한다. 적용 질문은 개념 연습으로 실제 측정 결론을 자동 채점하지 않는다. 새 기준 성능 측정, 미병합 콘텐츠 라이브러리, React/Next.js 신규 실습, 배포·블로그 발행은 포함하지 않는다. 후속 개념별 실행 유형과 독립 실습 방향은 `docs/LEARNING_MODEL.md`의 미구현 항목이다.

## T25. UI·퀴즈·지식 라이브러리와 개념 우선 학습 통합 (2026-11-10)

- [x] `design/clear-learning-sections`의 기존 퀴즈·상황·라이브러리와 T23 학습 UI의 충돌 6개 파일을 기능 보존 방식으로 해결
- [x] Microtask 기본 개념 안내·고정 예제 실제 출력·단계 재생·후속 문제·초기화와 선택적 심화 마운트/정리 유지
- [x] 심화 정렬 및 다른 세 소주제의 사전 개념·통제 상황·선택적 예상·실제 실행·적용 질문·재도전 통합
- [x] 미적용/잘못된 조건의 실행 차단, 결과/원본 상세 접기, 실행 기록·다운로드·측정 경계 유지
- [x] 질문 197개·개념 49개·상황 4개와 SQLite 다운로드를 홈 및 기존 학습 경로와 함께 보존

검증: `npm run typecheck`, `npm run lint`, `npm run test -- --run`(75건), `npm run content:check`(197/49/4), `npm run test:content`(4건), `npm run build`(266개 정적 경로), `npm run test:e2e`(production Chromium 42건), `git diff --check` 통과. 전체 E2E에서 발견한 신규 학습 여정의 탐색 경쟁은 카테고리 URL 확인과 소주제 목록 범위 지정으로 수정했다. 마지막 표시 단계 번호/배경 설명 접기 수정 뒤 production build 및 `npm run test:e2e -- tests/e2e/learning.spec.ts tests/e2e/learning-journey.spec.ts tests/e2e/quiz.spec.ts tests/e2e/scenario.spec.ts`(17건)을 다시 검증했다. 최종 데스크톱·390px 학습 화면 및 모바일 퀴즈 스크린샷을 확인했다.

T23의 ‘미병합 라이브러리 미포함’은 당시 작업의 범위 기록이며, T25에서 라이브러리가 통합된다. React 상태 실습·새 기준 성능 수치·배포·블로그 발행은 이번 통합에 포함하지 않는다. Git 병합 커밋·원격 PR 반영은 통합 담당자의 후속 작업이다.


## T24. React 상태 스냅샷 작은 실습 (2026-11-10)

선행: T23·T25. 최신 개념 학습·퀴즈·상황·지식 라이브러리 위에 추가한 독립 동작 실습이다.

- [x] 홈의 직접 링크 또는 React 카테고리 → 소주제 → `/practice/react-state` 독립 실습 경로
- [x] 상태 스냅샷 개념 노트의 ‘직접 실행해 보기’에서 실제 실습 연결. 읽기 전용 예제와 실행 화면 구분
- [x] 실행 전 상태 스냅샷·대기열 설명, 구체적인 장바구니 +3 상황과 선택적 예상
- [x] 두 독립 React 상태에서 값 전달 세 번 / 순수 업데이터 전달 세 번 실제 실행. 이벤트 이전 값·예상 snapshot과 commit된 이후 수량 표시
- [x] 0→1 / 0→3, 재실행 1→2 / 3→6, 실행 후 패널별 해설·적용 질문·선택별 피드백
- [x] 전체 초기화 시 두 수량·예상·관찰·실행 횟수·해설·적용 답 제거. 새로고침 초기화. 이후 예상 수정이 이전 실행 예상에 영향 없음
- [x] 같은 실행 소스 `updates.ts`를 서버에서 읽어 표시, 공식 React 문서 두 개 링크
- [x] 키보드 단계 이동·버튼 실행·초기화와 390px 화면 검증

검증: 최신 T25 라이브러리/퀴즈와 통합한 뒤 `npm run typecheck`, `npm run lint`, `npm run test -- --run`(75건), `npm run content:check`(질문 197/개념 49/상황 4), `npm run build`(268개 정적 경로), `npm run test:e2e -- tests/e2e/react-state.spec.ts tests/e2e/learning-journey.spec.ts tests/e2e/knowledge.spec.ts tests/e2e/quiz.spec.ts`(production Chromium 13건), `git diff --check` 통과. 신규 E2E는 홈부터 진입, 예상 없이 실행, 두 상태 독립성, 실제 1/3→2/6→초기화 후 1/3, 예상 snapshot 보존, 해설·적용 답 초기화, 전체 실행 소스 일치, 직접 경로·새로고침과 모바일 키보드를 확인한다. 추가로 `/notes/react-state-snapshot`의 읽기 전용 예제에서 별도 동작 실습으로 이동하여 실제 1/3 업데이트를 검증했다. `test-results/react-state-desktop.png` 및 `react-state-mobile.png` 전체 화면을 시각 확인했고 가로 넘침이 없었다.

경계: 작은 동작 실습이며 시간 측정·성능 주장·RunRecord·저장·내보내기는 없다. 기존 네 측정 소주제·runner·측정 및 저장 계약·의존성·기준 결과는 변경하지 않는다. 배포·새 성능 측정·블로그 발행을 수행하지 않았다. 최신 라이브러리·퀴즈와 함께 통합 검증하며, rebase 완료·원격 반영은 coordinator가 진행한다.

## T26. 쉬운 설명과 실행을 연결하는 참조 경로 (2026-11-10)

선행: T24·T25. React 상태 실습과 Promise 퀴즈를 참조 경로로 다듬고 네 개념 노트의 본문을 개선했다.

- [x] 기본 사전 지식 → 쉬운 개념 → 구체적 상황 → 선택적 예상 → 실제 실행 → 값과 코드 대입 → 설명·용어 → 재시도 흐름
- [x] React 실제 세 호출을 같은 빌드 소스에서 추출해 패널에 표시. 실제 1/3·반복 2/6과 실행 전 값 대입 해설, 독립 상태·예상 snapshot·초기화 유지
- [x] Promise 예상 없이 실제 A/C/B 실행, 선택한 예상의 피드백, 6단계 재생·소스 강조·선택적 심화 유지
- [x] 네 노트(`js-promises`, `js-event-loop`, `react-state-snapshot`, `react-render-model`)의 쉬운 본문·예제·문단 제목과 기본/심화 분리. React 렌더 노트도 상태 실습으로 연결
- [x] 전체 노트 읽기 폭·본문 크기·간격과 기본 예제 뒤의 실습 연결 개선. 질문 197개·개념 49개·상황 4개와 SQLite 재생성·참조 보존
- [x] 나머지 45개 노트와 질문 본문의 쉬운 설명 전환은 별도 검토 (T29에서 완료)

경계: 실제 실행과 설명용 숫자 대입·단계 모형을 구분한다. 실행 소스·예상 인덱스·해설 버전·runner·측정·저장 계약과 의존성을 바꾸지 않는다. React 실습은 시간이나 렌더 횟수를 측정하지 않는다. 배포·새 성능 측정·블로그 발행은 포함하지 않는다.

검증: `npm run typecheck`, `npm run lint`, `npm run test -- --run`(75건), `npm run content:build`, `npm run content:check`(197/49/4), `npm run test:content`(4건), `npm run build`(268개 정적 경로), `npm run test:e2e -- tests/e2e/react-state.spec.ts tests/e2e/quiz.spec.ts tests/e2e/knowledge.spec.ts tests/e2e/learning-journey.spec.ts`(14건), 최종 UI 빌드의 `npm run test:e2e`(production Chromium 전체 46건), `git diff --check` 통과. 네 노트→실습 진입·선택 없는 실제 출력·오답/정답 피드백·재생/초기화·두 상태 반복/예상 snapshot·패널 코드/실제 소스 일치와 실행 이전값 대입을 확인했다. JSON 이전 버전과 비교해 질문 전체 및 나머지 45개 노트가 바뀌지 않았음을 확인했다. 실제 생성된 React 데스크톱/390px·Promise 390px·상태/Promise 노트 390px 스크린샷을 열어 읽기 순서·코드 영역·가로 넘침을 확인했다. 전체 E2E의 trace 검증은 기존 측정 회귀 확인이며 새 공개 성능 결과가 아니다.

## T27. 홍보 전 학습·재실행 검토 수정 (2026-11-10)

선행: T26 및 공개 전 읽기 전용 검토. 별도 Orca 작업 공간 `fix-publish-learning-review`에서 구현했다.

- [x] 결과에 실행 당시 규모·seed·정렬·대상·반복 횟수와 기록 환경 표시. 다음 반복/환경/예상 설정을 바꿔도 이전 RunRecord·차트는 유지하고 변경 안내·실행 버튼 문구로 구분
- [x] URL에 검증된 5/10회 반복만 보존. 반복 변경·뒤로/앞으로 이동은 다음 설정에 반영하고 실행기는 유지. 이력 재시작에서 10회→10회 복원
- [x] 개인 기기·OS·throttling·DevTools·캐시를 URL에 넣지 않고 재확인·재입력 안내. UI 미지원 반복 기록은 기본 5회로 시작한다는 한계 명시. runner의 1~100회 허용 범위와 기록 계약은 유지
- [x] 가상화의 일부만 보이는 마지막 행과 클램프, 모듈 범위 memo 자식·부모 useMemo·visible 전달, var의 모듈/정적 초기화 블록 범위, undefined/TDZ, async 반환의 thenable 상태 채택, 공유 클로저 설명 수정
- [x] 제네릭 기본 예제를 유지하면서 실제 판별 union switch/default assertNever 추가. LRU 예제와 기본 확인 질문 정렬. 제공하지 않은 FIFO 이상 반례는 기본 문제에서 제거
- [x] 검토한 9개 노트에 선택적 힌트·핵심 포인트·예시 답변 제공. 키보드/390px 가독성 확인. SQLite `metadata.selfChecks`로 원본과 동등한 가이드 내보내기
- [x] 홈 추천에 출력 순서 퀴즈→선택적 긴 계산 비교 순서 명시. 현재 실험 1.2.0과 보존 baseline 1.1.0을 문서에서 구분
- [ ] `algo-structures`의 큰 개념 묶음 분리 및 별도 예제 설계
- [ ] 나머지 40개 노트의 자기 설명 가이드와 전체 질문 본문의 추가 검토

검증: `npm ci`, `npm run typecheck`, `npm run lint`, `npm run test -- --run`(16파일 81건), `npm run content:build`, `npm run content:check`(질문 197/개념 49/상황 4), `npm run test:content`(5건), `npm run build`(268개 정적 경로), `npm run test:e2e -- tests/e2e/publish-review.spec.ts tests/e2e/learning-journey.spec.ts tests/e2e/scenario.spec.ts tests/e2e/url-state.spec.ts tests/e2e/runs.spec.ts tests/e2e/knowledge.spec.ts tests/e2e/worker.spec.ts --grep-invert 'Chrome trace'`(production Chromium 25건), `git diff --check` 통과. 마지막으로 수동 환경 편집 snapshot 보존 검증과 스크린샷을 추가한 `npm run test:e2e -- tests/e2e/publish-review.spec.ts`(2건)도 통과했다.

예제 검증은 실제 JSON 코드를 읽어 부분 행 경계·범위, 같은/새 클로저 호출 결과, React SSR의 필터된 목록 결과, 완전한 union 컴파일 및 case 누락 시 타입 오류를 확인한다. 브라우저는 기록 10회/다음 5회 구분·runId 유지·뒤로/앞으로·환경 편집·이력 링크·새 10회 실행과 9개 노트 disclosure를 확인했다. 기존 학습 여정·스토리지 실패·JSON/CSV·Worker 일치/미지원/중단/가시성 오염 경로도 통과했다. `publish-review-record-snapshot-desktop.png`와 `publish-review-self-check-mobile.png`를 열어 읽기 순서와 가로 넘침을 확인했다.

경계: 시간 계측·정렬 실행·통계·취소·저장 스키마·실험/해설 버전·기존 baseline은 변경하지 않는다. 이번 브라우저 실행값은 정확성 검증이며 공개 성능 결과가 아니다. 전체 E2E와 Chrome trace는 재실행하지 않았다. 전체 커리큘럼 완료·새 실험·배포·접근 범위 전환·블로그/LinkedIn 발행을 포함하지 않는다. 커밋·PR·원격 반영은 통합 담당자의 후속 작업이다.

## T28. 한국어 우선 공식 참고 링크 (2026-11-10)

선행: T27. 사용자에게 보이는 콘텐츠·학습·실습의 공식 참고 링크를 점검했다.

- [x] 리다이렉트를 따르는 제한된 동시 GET과 실제 본문 단락으로 한국어 문서 확인. 자동 본문 확인 75문서와 직접 읽어 확인한 Git/Recoil 2문서를 적용
- [x] 77문서의 고유 기존 URL 78개(기존 유효 fragment 포함), 소스 내 281곳을 한국어 공식 링크로 변경. 기존 한국어 1개는 유지하고 영문 원문 58개는 유지
- [x] React 실습 링크에 실제 한국어 제목 ‘스냅샷으로서의 State’, ‘state 업데이트 큐’ 사용. 부분 번역 Fragment는 ‘일부 영문’, 유지한 참고 자료는 필요한 곳에 ‘영문’ 표시
- [x] 한국어 절 ID를 확인하고 기존 `run-to-completion` 유지. 이번 변경에서 제거한 fragment 없음. 번역 경로 404나 본문 대부분 영문인 페이지로 치환하지 않음
- [x] JSON→SQLite 재생성, 한국어 우선/원문 유지/fragment 검증 지침을 콘텐츠 계약에 기록

영문 유지 예: MDN Worker 사용·데이터 전달, 보안 공격/일부 CSS·DOM 문서, TypeScript classes/narrowing/modules/tsconfig, Next.js·RFC·대학 자료. TypeScript 5개 대응 문서는 본문 한국어를 확인하고 적용했으나 tsconfig는 한국어 경로에서도 본문 대부분 영문이라 원문을 유지했다. OSTEP 저자 호스트에 한국어 구판도 있으나 판본 차이와 개별 대응 확인 범위 때문에 인용 중인 원문은 유지했다. 공식 원문을 비공식 번역으로 대체하지 않았다.

검증: `npm run content:build`, `npm run content:check`(질문 197/개념 49/상황 4), `npm run test:content`(5건), `npm run typecheck`, `npm run lint`, `npm run test -- --run src/content/knowledge`(기존 7건), `npm run build`(268개 정적 경로), `git diff --check` 통과. GET 언어 후보 90개와 보존 원문 61개를 확인했고, 적용한 최종 한국어 링크는 HTTP 200, 확인한 보존 원문은 200/206이었다. 번역 메뉴만으로 판단하지 않고 MDN 실행 모델·React 상태·TypeScript 기본 타입/제네릭 등의 실제 한국어 문단을 읽었다. Git은 한국어 장 slug와 본문, Recoil은 짧은 본문을 별도로 확인했다.

네트워크 검사/적용 스크립트와 임시 증거는 `/tmp/t28-verify.py`, `/tmp/t28-extra.py`, `/tmp/t28-apply.py`, `/tmp/t28-urls.json`, `/tmp/t28-evidence.json`, `/tmp/t28-extra-evidence.json`, `/tmp/t28-retained-check.json`, `/tmp/t28-applied.json`, `/tmp/t28-summary.json`에 있다. 임시 파일은 저장소 산출물이나 영구 증거로 커밋하지 않는다. 변경은 참고 URL·제목 및 지침에 한정하며 질문 본문·학습 실행·측정·저장 계약·의존성은 바꾸지 않는다. 링크 수정용 신규 테스트·전체 E2E·배포·병합은 수행하지 않았다.

## T29. 전체 개념 노트의 쉬운 설명 통일 및 질문 197개 실전 면접 답변화 (2026-11-10)

선행: T26·T27·T28. 개념 노트와 질문 목록의 역할을 분리하고 49개 개념 노트와 197개 질문 전체의 문체·난이도를 통일했다.

- [x] 질문 197개(`q-001`~`q-197`)의 제목·핵심 답변·꼬리질문 판단 기준(`reasoning`)·자주 하는 실수(`pitfall`)를 두괄식 실전 면접 답변 톤(`~입니다 / ~합니다`)으로 전면 재작성. 경험 문항(`kind: "experience"`)은 허위 사례 없이 답변 구성 가이드로 유지
- [x] 개념 노트 49개 전체의 요약·필요 이유·본문·예제 해설·경계·확인 질문을 구체적 현상에서 출발하는 친절한 설명체(`~합니다 / ~해요`)로 통일하고 문단 내 평서형/경어체 혼용 제거
- [x] `/notes` 질문 목록 탭에 핵심 답변 첫 문장 미리보기를 추가하고 `/questions/[id]` 섹션 제목을 실전 면접 답변 흐름에 맞게 개선
- [x] 모든 질문·개념의 ID·원본 번호·카테고리·개념 연결·참고 URL·실행 예제 코드(`example.code`) 보존 및 `public/data/cs-knowledge.sqlite` 재생성

검증: `npm run content:build`, `npm run content:check`(질문 197/개념 49/상황 4), `npm run test:content`(5건), `npm run typecheck`, `npm run lint`, `npm run test -- --run`(16파일 81건), `npm run build`(268개 정적 경로), `npm run test:e2e -- tests/e2e/knowledge.spec.ts tests/e2e/publish-review.spec.ts tests/e2e/react-state.spec.ts tests/e2e/quiz.spec.ts tests/e2e/scenario.spec.ts tests/e2e/home.spec.ts`(production Chromium 17건), `git diff --check` 통과.

경계: 실행 코드·측정 구간·저장 스키마·실험/해설 버전·기존 baseline 수치와 공식 참고 URL은 변경하지 않는다. `algo-structures`의 개념 분리와 나머지 노트의 `selfCheck` 추가 확장은 별도 후속 항목으로 남긴다. 새 성능 측정·배포·블로그 발행은 포함하지 않는다.

## T30. 학습 진입 정리와 서비스 설계·요청 경쟁 실습 (2026-11-11)

선행: T25~T29. 로컬 검토 브랜치 `feat/clear-learning-entry`에서 진행했다.

- [x] 제품명 유지, 홈 제목 ‘개념 · 판단 · 실험’과 Promise 출력 순서 CTA, 목적별 개념·상황 판단·직접 실험 경로로 정리. 중복 단계 안내 제거, 실행 가능/준비 중 주제 구분
- [x] 홈과 상황 목록에서 티켓팅·챗봇·결제·대시보드 설계 주제 탐색. 기존 네 상황 ID/연결 보존, 챗봇 네 장면과 결제 확정 한 장면 추가, 18장면의 권장 답 위치 분산
- [x] `/practice/ticketing-requests`: 날짜별 300/800/1500 ms 모의 지연, 고정 좌석, 빠른 날짜 변경. 응답 전체 반영/최신 번호·날짜 확인/이전 요청 취소+최신 확인을 같은 입력으로 비교
- [x] 현재 날짜·응답 날짜·요청 번호·반영/무시/취소 타임라인, 선택 예상·적용 질문·초기화. 조건 변경/초기화/이탈의 타이머 취소와 세대로 오래된 완료 콜백 배제
- [x] React·MDN·OWASP·Stripe 공식 본문을 읽고 신규 해설·예시 답안·모형 직접 집필. 실제 실험/읽기 전용 설계, 모의 네트워크/서버 보장을 구분. 출처 정책과 기존 전체 자료 검토의 경계를 `CS_CONTENT_CONTRACT.md`에 기록
- [x] 질문 197개·개념 49개 보존, 상황 5개·관계 무결성과 동일 JSON의 SQLite 재생성. 측정 기록의 저장 대상 안내, 메뉴와 준비 중 fallback 교정

검증: `npm run typecheck`, `npm run lint`, `npm run test -- --run`(17파일 87건, 신규 결정적 요청 경쟁·같은 날짜 재요청·지연 snapshot·취소·reset/dispose 6건 포함), `npm run content:build`, `npm run content:check`(197/49/5), `npm run test:content`(5건), `npm run build`(270개 정적 경로), `npm run test:e2e -- tests/e2e/request-race.spec.ts tests/e2e/home.spec.ts tests/e2e/learning-journey.spec.ts tests/e2e/scenario.spec.ts tests/e2e/knowledge.spec.ts tests/e2e/react-state.spec.ts tests/e2e/runs.spec.ts`(production Chromium 26건), `git diff --check` 통과. 최종 라디오 배치와 출처 링크 수정 뒤 content/build/typecheck/lint 및 `npm run test:e2e -- tests/e2e/request-race.spec.ts`(4건) 재검증. `request-race-desktop.png`, `request-race-mobile.png`를 열어 라디오·단일 열·가로 넘침 없음을 확인했다. 홈 390px screenshot과 Orca 브라우저 localhost 홈도 확인했다.

경계: 새 실습은 모의 타이머 요청이며 실제 서버/API/공연/좌석 확보/결제/AI 모델을 호출하지 않는다. ms는 설정된 지연이고 성능 측정값이 아니다. 챗봇과 결제는 설계 판단 문제이며 실제 실행 데모로 표시하지 않는다. 시간 계측·runner·통계·Worker·저장 스키마·의존성·기존 baseline은 변경하지 않았다. 기존 197개 질문/49개 노트의 참조 구조를 점검했으나 전체 본문 전수 사실 검토로 주장하지 않는다. 전체 E2E·Chrome trace·새 기준 성능 수집·커밋·push·PR·배포·블로그 발행은 수행하지 않았다. 로컬 production preview `http://127.0.0.1:3100`을 사용자 검토용으로 유지한다.

## T31. 기술별 학습으로 탐색 구조 통합 (2026-11-11)

- [x] 홈의 개념/질문/실험별 병렬 진입을 기술별 학습으로 통합. HTML → CSS → JavaScript → TypeScript → React → Next.js 및 Network·Browser·설계·OS·알고리즘 제공. Next.js는 전용 콘텐츠가 없어 준비 중 표시
- [x] 기술 페이지에서 개념 목록·접힌 연결 질문·실행 가능한 실습을 함께 탐색. 개념 상세의 설명/실습/질문 이동과 질문 상세의 기술 페이지 복귀 제공
- [x] 기존 개념 49개는 정확히 하나의 기술 주제에 배치하고 기존 학습 실험 6개 모두 연결. 기존 상세 URL·이전 실험 분류 URL 보존. 티켓팅·챗봇·결제·대시보드 상황 경로 유지
- [x] 전체 개념/질문 검색은 보조 메뉴, 측정 기록은 홈 하단으로 이동. 홈 대표 문구·기존 학습 본문·실험 로직·계측/저장 계약 보존

검증: `npm run typecheck`, `npm run lint`, `npm run test -- --run src/content/learning/subjects.test.ts`(3건), `npm run build`(279경로), `git diff --check`. `npm run test:e2e -- tests/e2e/subjects.spec.ts tests/e2e/home.spec.ts tests/e2e/learning-journey.spec.ts tests/e2e/knowledge.spec.ts tests/e2e/request-race.spec.ts` 18건 통과. 추가 `subjects/react-state/learning/home` 검증에서 13건 통과 후 옛 내비게이션을 찾던 2건 중단, 새 경로로 테스트 수정 후 `npm run test:e2e -- tests/e2e/learning.spec.ts --grep '학습은 질문|카테고리에서 예상'` 2건 통과. 총 28개 고유 브라우저 테스트 확인. 홈 데스크톱·390px와 JavaScript 주제 모바일 스크린샷 시각 확인.

콘텐츠 추가 집필·기준 성능 수집·배포·커밋·PR은 수행하지 않았다. 기존 작업 브랜치 `feat/clear-learning-entry`에서 로컬 검토용으로 이어 작업한다.

### T30·T31 PR 전 통합 검증 (2026-11-11)

agy의 학습 문구 수정까지 함께 보존했다. `npm run typecheck`, `npm run lint`, `npm run test -- --run`(18파일 90건), `npm run content:check`(197/49/5), `npm run test:content`(5건), `npm run build`(279경로), `git diff --check` 통과. `npm run test:e2e -- tests/e2e/subjects.spec.ts tests/e2e/home.spec.ts tests/e2e/knowledge.spec.ts tests/e2e/learning-journey.spec.ts tests/e2e/learning.spec.ts tests/e2e/react-state.spec.ts tests/e2e/request-race.spec.ts tests/e2e/scenario.spec.ts tests/e2e/runs.spec.ts` production Chromium 35건 통과. 위 T30·T31의 커밋/PR 미수행 표기는 로컬 검토 시점의 상태이며 사용자 요청에 따라 이 변경을 개인 계정 jongsujin으로 커밋·push·PR 제출한다. 배포·병합·새 기준 성능 측정은 포함하지 않는다.

## T32. 기초부터 원리·설계 적용까지의 단계별 커리큘럼 (2026-11-11)

선행: T30·T31. 브랜치 `feat/progressive-curriculum`의 로컬 검토 작업.

- [x] 11개 기술 주제에 시작하기 → 기초 익히기 → 원리 이해하기 → 설계에 적용하기와 시작 전 지식·다음 기술 진입 기준 제공. 심화는 접어서 선택하고 단계 잠금 없이 탐색
- [x] 독자 집필 입문·기초 노트 43개 추가(HTML 4, CSS 4, JavaScript 13, TypeScript 4, React 5, Next.js 8, 보충 CS 5). 기존 49개 노트·197개 질문·6개 실제 실습·5개 상황 ID 및 본문 보존
- [x] 각 새 노트의 짧은 설명·읽기 코드·확인 질문·힌트·예시 답변과 공식 참고 출처 제공. 노트별 추천 위치·이전/다음 읽기와 마지막 적용 단계 연결
- [x] 모든 개념의 단일 단계 배치와 개념/실습/상황 참조 검증. SQLite에 동일 노트와 metadata.curriculum 내보내기, 기존 8개 콘텐츠 카테고리·테이블 스키마 유지
- [x] Next.js 16 App Router 기준 읽기 학습과 별도 실행 환경의 경계를 표시. 단계별 직접 과제·자기 점검 기준을 제공하되 자동 채점·완료 저장을 주장하지 않음

검증: `npm run typecheck`, `npm run lint`, `npm run test -- --run`(20파일 111건), `npm run content:build`, `npm run content:check`(197/92/5), `npm run test:content`(6건), `npm run build`(322경로), `git diff --check`. `npm run test:e2e -- tests/e2e/curriculum.spec.ts tests/e2e/subjects.spec.ts tests/e2e/home.spec.ts tests/e2e/learning-journey.spec.ts tests/e2e/learning.spec.ts tests/e2e/knowledge.spec.ts tests/e2e/react-state.spec.ts tests/e2e/request-race.spec.ts` production Chromium 31건 통과. 마지막 기초 예제 단순화·힌트·참고 링크 반영 뒤 content/SQLite/lint/build, 관련 단위 24건, curriculum/subjects E2E 5건 재통과. 추가로 curriculum의 JavaScript 입문 E2E 1건에서 데스크톱 캡처와 키보드 심화 펼치기 확인. 모바일 390px의 11개 주제와 시작 노트 가로 넘침 없음 확인. HTML 폼 label/required·DOM 클릭·CSS 박스 계산, JS 실제 예제 출력과 비동기 순서, TS 타입 검사, React 예제 실제 SSR을 검증했다.

상세 범위·집필 출처·데이터 계약은 `docs/PROGRESSIVE_CURRICULUM.md`를 따른다. 기존 측정·저장·Worker·의존성·baseline은 변경하지 않았다. 새 자유 코드 실행기·서버 API·성능 측정·자동 학습 기록·커밋·push·PR·배포는 이번 로컬 검토에 포함하지 않는다.

## T33. 반복 펼치기와 텍스트 링크 탐색 축소 (2026-11-11)

- [x] 기술 페이지의 원리 단계·개별 질문 아코디언 제거. 모든 단계는 바로 표시하고 원리는 제목 중심의 간결한 목록으로 구성
- [x] 과제 확인 기준·노트 심화 설명·생각할 단서·공식 출처·정렬 비교 방식 설명을 기본 노출. 예시 답변은 한 번의 공개 동작으로 통합
- [x] 노트에서 관련 면접 질문 세 개와 핵심 답변을 바로 표시하고 추가 질문만 묶어 접기. 꼬리질문·참고자료가 필요할 때 상세 페이지로 이동
- [x] 실습·설계 상황 이동을 용도·제목·설명이 보이는 카드로 통일하고 동일 실습 목적지 중복 제거. 관련 개념은 간결한 보조 링크로 제공
- [x] 무거운 심화 실험·전체 실행 소스·환경 설정·원본 수치의 선택적 공개와 기존 실행/취소/저장 경계 유지

검증: `npm run typecheck`, `npm run lint`, `npm run build`(322경로), `git diff --check` 통과. `npm run test:e2e -- tests/e2e/curriculum.spec.ts tests/e2e/subjects.spec.ts tests/e2e/home.spec.ts tests/e2e/knowledge.spec.ts tests/e2e/learning-journey.spec.ts tests/e2e/learning.spec.ts tests/e2e/react-state.spec.ts tests/e2e/request-race.spec.ts tests/e2e/publish-review.spec.ts`에서 32건 통과, 옛 링크 이름을 찾던 React 이동 1건 중단 후 목적지 선택자로 수정하여 `npm run test:e2e -- tests/e2e/react-state.spec.ts --grep '상태 개념 노트'` 통과. 총 33개 고유 흐름 확인. `npm run test:e2e -- tests/e2e/knowledge.spec.ts tests/e2e/curriculum.spec.ts --grep '기본·심화|JavaScript 입문|각 주제'` 3건으로 화면 캡처·모바일/데스크톱 시각 검토 재확인. 새로운 정적 문구 전용 테스트는 추가하지 않았다.

T32의 ‘심화는 접어서 선택’은 초기 구현 기록이며 T33에서 기본 노출로 변경한다. 학습 본문·콘텐츠 수·측정 로직·저장 계약·의존성 변경은 없다. 로컬 검토 브랜치에서 이어 작업하며 커밋·push·PR·배포는 수행하지 않았다.

### T32·T33 PR 제출

사용자의 로컬 검토 승인 후 두 작업을 함께 제출한다. 위의 커밋·push·PR 미수행 표기는 각 로컬 검토 시점의 기록이다. 커밋과 GitHub 작업은 개인 계정 jongsujin만 사용하며 배포·자동 병합은 수행하지 않는다.

## T34. 문서형 인상을 줄이는 학습 UI 개선 (2026-11-12)

선행: T32·T33. 별도 브랜치 `feat/learning-workspace-polish`.

- [x] 홈의 실제 Promise 퀴즈 코드 일부 미리보기와 기술별 구체적인 학습 범위 표시
- [x] 네 단계 커리큘럼 구획, 개념 상세의 데스크톱 학습 안내·읽기 영역 분리, 모바일 단일 흐름
- [x] 중립 표면·일관된 간격/곡률·주요 행동 강조·키보드 초점·reduced-motion 적용
- [x] 기존 학습 본문·섹션 순서·실험 실행/측정/저장 로직 보존 및 연관 브라우저 흐름 검증

검증: `npm run typecheck`, `npm run lint`, `npm run build`(322경로), home/curriculum/knowledge/subjects/quiz/request-race/react-state/scenario E2E 24건 통과. 마지막 홈 수정 뒤 typecheck/lint/build 및 home E2E 3건 재통과. `git diff --check` 통과. 홈 데스크톱·390px, Next.js 입문 노트 모바일을 시각 확인. 상세 방향·변경·출처·실행 명령·검증 경계는 `docs/UI_POLISH.md` 참고. 원본 Unslop은 개인 Codex 스킬 폴더에 설치했고 앱 의존성은 추가하지 않았다. 전체 E2E·새 성능 측정·커밋·push·PR·배포는 수행하지 않았다. production 로컬 미리보기 `http://127.0.0.1:3101` 유지.

## T35. 흑백 학습 공간으로 UI 재작업 (2026-11-12)

선행: T34 로컬 시안 검토. 사용자가 밝은 배경·녹색 강조 시안을 채택하지 않아
제공한 검정/회색 참고 화면에 맞춰 같은 브랜치에서 다시 작업했다.

- [x] 순수 무채색 ramp·232px 공통 사이드바·절제된 제목과 작은 카드로 재구성
- [x] 홈·커리큘럼·노트·퀴즈·React·요청 경쟁·시나리오·측정/기록의 표면과 컨트롤 통일
- [x] 모바일 메뉴 열기/이동 후 닫기·키보드 초점·reduced-motion·가로 넘침 검증
- [x] 학습 콘텐츠·섹션 순서·실행/계측/Worker/저장 로직 보존 및 기존 브라우저 흐름 확인

검증: typecheck/lint/build(322경로) 통과. home/curriculum/knowledge/subjects/quiz/request-race/react-state/scenario/runs E2E 28건 중 27건 통과 후, 사이드바 추가로 중복된 React 테스트 링크 선택자를 홈 카드로 한정하여 React 3건 재통과. 데스크톱·390px 화면과 실제 기본 정렬 결과/저장 기록 선택·상세를 확인했다. 주요 글/버튼 대비 15.74:1, 보조 글/올린 표면 6.31:1. 세부 검증 경계·T34 시안 이력·출처는 `docs/UI_POLISH.md` 참고. 전체 E2E·기준 성능 측정·배포·커밋·push·PR은 이 로컬 구현에서 수행하지 않았다.

## T36. 승인된 흑백 디자인에 라이트 모드 추가 (2026-11-12)

선행: 사용자 T35 디자인 승인. 기본 다크와 기존 레이아웃을 유지하고 라이트 선택만 추가한다.

- [x] 공통 색 역할 토큰과 무채색 라이트 ramp를 추가하고 코드·표·결과 차트·hover·초점을 대응
- [x] 데스크톱/접힌 모바일 메뉴 밖에서 접근할 수 있는 키보드 테마 버튼 제공
- [x] 유효한 선택만 localStorage에 저장·첫 페인트 전 복원, 저장소 차단 시 탭 내 전환 유지
- [x] 양방향 전환·이동/새로고침·첫 프레임·잘못된 값·저장소 실패·모바일 메뉴 공존 검증

검증: `npm run typecheck`, `npm run lint`, `npm run build`(322경로), `npm run test:e2e -- tests/e2e/theme.spec.ts tests/e2e/quiz.spec.ts tests/e2e/react-state.spec.ts tests/e2e/runs.spec.ts` 13건 통과. 다크 홈과 라이트 홈/노트/퀴즈/실제 정렬 결과/390px 홈 시각 검토. 라이트 본문 대비 17.18:1·보조 글 5.52:1·버튼 17.93:1. `git diff --check` 통과. 실행/계측/저장 계약·콘텐츠·의존성 변경 없음. 세부 구현과 검증 경계는 `docs/UI_POLISH.md` T36 참고. 전체 E2E·기준 성능 측정·배포·커밋·push·PR 갱신은 이 로컬 구현에서 수행하지 않았다.

## T37. Google Forms 피드백과 비공개 저장소 대응 (2026-11-13)

- [x] 비공개 Lab 소스·원본 측정 자료의 공개 링크 제거, 블로그 파비콘 재사용
- [x] 정중한 질문과 소개·감사 메시지로 Google Form 구성 및 게시
- [x] 이메일 자동 수집·로그인 요구·응답 요약 공개 없이 필수 의견과 선택 이메일 제공
- [x] 본문 다음 공통 피드백 영역과 새 탭 링크, 공식 도메인 경로만 자동 입력
- [x] 검색 파라미터·해시 제외 및 외부 iframe/스크립트 없는 연결

검증 범위와 운영 방법은 `docs/FEEDBACK.md` 참고. 앱 변경은 PR 검토 후 반영하며 폼 게시와 앱 배포는 구분한다.

## T38. Vercel Web Analytics 연결 (2026-11-16)

- [x] 최신 main(49b476c)을 반영한 기능 브랜치에서 `@vercel/analytics` 2.0.1 설치
- [x] 루트 레이아웃에 Next.js용 `Analytics`를 한 번 배치하여 페이지 방문 수집 연결

검증: `npm run lint`, `npm run build`(323개 정적 페이지 생성) 통과. 별도 사용자 정의 이벤트는 추가하지 않았다. 실제 방문 집계는 Vercel 프로젝트의 Web Analytics 활성화와 변경사항 배포 후 확인해야 한다. 로컬 설치·빌드 확인은 운영 데이터 수신 확인을 뜻하지 않는다.
