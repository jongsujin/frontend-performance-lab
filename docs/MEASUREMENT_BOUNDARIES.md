# 실행·계측 계약 (T08~T16)

현재 실행 코드의 실험 버전은 `main-thread@1.2.0`이다. 보존된 공개 baseline `results/main-thread/1.1.0/`은 당시 1.1.0 소스·환경의 결과이며 현재 UI에서 새로 실행한 값과 같은 버전으로 합치지 않는다. `1.0.0` 이후 응답 체험 UI가 추가되어 계측 부가 비용 조건이 달라졌다. 이전 버전 기록은 보존하고 버전 간 수치를 합치지 않는다. 이 문서는 현재 코드의 구간과 한계를 설명하며, 공개 기준 성능 보고서가 아니다.

## 입력과 실행 순서

- 준비 Worker가 생성한 전체 원본을 실행 시작 시 복사한다. 대시보드 검색·유형 필터는 탐색 조건이며 비교 입력을 줄이지 않는다. 정렬 필드·방향은 공유한다.
- 공통 `sortEvents`는 배열을 복사한 뒤 같은 비교 함수를 사용한다. 이 함수 내부의 복사 비용은 모든 전략의 계산 구간에 포함된다.
- 각 표본 전 원본에서 배열을 다시 복원한다. 복원·Worker warm 준비·기준 결과 생성은 핵심 완료 구간 밖이다.
- sync → microtask → worker cold → worker warm 순서로 시작하고, 각 반복마다 시작 전략을 한 칸 순환한다. 각 조건 워밍업 1회 후 기본 측정 5회, 보고서용 10회를 선택할 수 있다. 표본의 `sequence`에 실제 순서를 보존한다.

## ms 구간

| 값 | 시작 → 종료 |
| --- | --- |
| restore | 각 표본의 입력 배열 복원 전 → 후 |
| sync compute | 공통 정렬 함수 진입 전 → 반환 후 |
| microtask compute | Promise 반응 콜백 안에서 공통 정렬 진입 전 → 반환 후 |
| sync completion | 동기 호출 시작 → 결과 반환 |
| microtask completion | Promise 예약 직전 → 콜백에서 계산 결과 준비 |
| Worker compute | Worker 자신의 `performance.now()`로 정렬 전 → 후 |
| Worker cold completion | Worker 생성 직전 → 결과 메시지 수신 |
| Worker warm completion | 이미 ready인 Worker의 `postMessage` 직전 → 결과 수신 |
| validation | 전체 항목·순서·필드의 기준 결과 비교 전 → 후 |
| render | 선택적인 화면 반영 콜백 전 → 콜백 완료. 현재 화면은 표본마다 렌더링하지 않으므로 null·미수집 사유 |

Worker의 절대 시각을 메인 스레드 시각에서 빼지 않는다. 왕복 시간과 내부 계산 시간의 차이를 순수 복사 시간으로 부르지 않는다. Worker 준비와 정렬 요청의 합산 제한 시간은 기본 30초이며, warm 준비에도 별도 30초 제한이 있다.

`fpl/<runId>/<sampleId>/<구간>` User Timing 이름을 사용하고 각 표본 종료 시 해당 mark·measure만 정리한다. Chrome trace는 정리된 User Timing 기록도 확인할 수 있다.

## Long Task와 오염

준비·복원 뒤 macrotask 경계를 한 번 지난 후 관측을 시작한다. 핵심 작업이 반환하면 관측 구간을 닫고, 두 task 경계와 `takeRecords()`를 통해 현재 task의 관측 전달을 비운 뒤 결과를 확정한다. 그 다음 검증과 선택적 화면 반영을 수행한다.

관측값은 핵심 구간 `[start, end)`와 겹치는 **메인 스레드 Long Task 전체 duration**을 합산한다. 경계에 걸친 task를 잘라내지 않으므로 핵심 계산 시간보다 클 수 있다. task 수준 관측에는 같은 task의 계측·콜백 부가 비용이 포함될 수 있다. Worker 내부 계산이나 TBT·INP를 뜻하지 않는다. 관측기 미지원/시작 실패는 `unsupported`, 값 `null`과 사유로 기록하며, 지원하지만 관측된 task가 없으면 수집된 0이다.

표본 시작 시 이미 숨겨진 탭이거나 표본 중 visibilitychange가 한 번이라도 발생하면 `visibility-change`로 기록한다. 원본은 남기고 기본 유효 표본에서 제외한다. 워밍업·실패·중단 표본도 제외한다. 종료 경로마다 Worker·타이머·abort/visibility 리스너·관측기·User Timing을 정리한다.

관련 명세: [Long Tasks API](https://www.w3.org/TR/longtasks-1/), [PerformanceObserver.takeRecords](https://developer.mozilla.org/en-US/docs/Web/API/PerformanceObserver/takeRecords).

## 환경과 현재 화면

브라우저·언어·논리 코어 수·빌드 모드·초기 가시성·빌드 Git 커밋을 자동 기록한다. 미커밋 변경이 있는 빌드는 커밋에 `-dirty`를 붙이고 Git 정보가 없는 소스 배포는 미수집으로 둔다. 기기·OS·throttling·DevTools·캐시 조건은 사용자가 입력하며 미입력 값은 추정하지 않는다.

현재 화면은 네 조건 실행·중단, 원본 기반 중앙값·최소/최대·표본 수, 원본 표본/JSON, 독립 입력창·메인 스레드 frame 표시를 제공한다. frame 표시에는 React 상태 대신 DOM ref를 사용하고 reduced-motion을 존중한다. 입력 응답성 수치를 수집하지 않는다. 결과는 IndexedDB에 저장하고 JSON/CSV로 내보낼 수 있으며 `/runs`에서 기록을 확인한다. 결과 화면은 실행 종료 후에만 갱신하므로 표본별 render 시간은 계속 미수집이다. 원격 CI는 사용자 요청으로 제거했으며 로컬 검사로 검증한다.

## 로컬 검증과 trace

`npm run typecheck`, `npm run lint`, `npm run test -- --run`, `npm run build`, `npm run test:e2e` 순서로 검증한다. Chromium E2E는 실제 Worker 정렬의 전체 결과 일치, 재실행·중단·미지원 상태를 확인한다. trace 검증은 100만 건의 User Timing duration과 원본 표본을 대조하며, 비교 허용 오차는 직렬화 정밀도에 대한 것으로 성능 임계값이 아니다.

trace와 해당 실행 기록은 로컬 `test-results/execution-chrome-trace.json`, `test-results/execution-run.json`에 생성된다. 자동화 및 tracing이 켜진 검증 실행이므로 공개 baseline으로 사용하지 않는다. 고정 환경·10회 이상 표본·해석·원본 영구 링크를 포함한 공개 보고서는 T18~T20에서 별도로 만든다.

동일 조건 비교는 실험 버전·커밋·실행 조건·환경·체험 주의사항이 모두 같은 기록만 나란히 표시한다. 저장된 요약은 원본에서 재계산하며 미지원 미래 스키마는 원본 보존·다운로드만 제공하고 집계하지 않는다. CSV의 수식 시작 문자열에는 작은따옴표를 붙이므로 정확한 원문 보존은 JSON을 기준으로 한다.
