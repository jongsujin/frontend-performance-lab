# main-thread@1.1.0 재현 절차

## 목적과 가설

같은 합성 이벤트의 정렬을 sync·Promise Microtask·Worker cold·Worker warm으로 실행해 계산 시간, 완료 시간, 메인 스레드 Long Task를 구분한다. Promise가 별도 스레드라는 가정이나 Worker 총시간의 우위를 전제하지 않는다. 입력 반응은 독립 입력창과 frame 표시로 체험하며 수치/INP로 기록하지 않는다.

## 보관 기준 실행의 가용성

2026-11-16 공개 준비에서 기존 Chrome trace Release를 삭제했다. 보관 기준 실행의 JSON·CSV와 당시 검산 기록은 유지하지만, 새 clone에는 원래 trace가 없어 기존 `verify-baseline.py`의 전체 trace 대조를 완료할 수 없다. 아래 자동 수집 절차는 새 trace를 생성한 경우에 적용한다. 원본 커밋 해시는 [이력 재작성 안내](HISTORY_REWRITE.md)의 대응표로 찾는다.

## 코드·환경 고정

1. 재현할 Git 커밋으로 이동하고 `git status --short`가 비어 있는지 확인한다. 원본이 바뀌면 기존 기준 실행 디렉터리를 덮어쓰지 않는다.
2. `.nvmrc`의 Node와 `packageManager`의 npm을 사용한다. `npm ci`, `npm run typecheck`, `npm run lint`, `npm run test -- --run`, `npm run build`를 실행한다.
3. `npm run start -- --hostname 127.0.0.1 --port 3100`으로 production을 실행한다. 개발 서버의 값을 혼합하지 않는다.
4. 브라우저/버전·OS·기기·메모리·전원 조건·자동화/수동·다른 앱 부하·DevTools UI·trace·CPU/network throttling·캐시·reduced-motion을 적는다. 모르는 조건은 미기록으로 남긴다. 단일 기기의 값을 다른 기기/브라우저 순위로 해석하지 않는다.

## 브라우저에서 실행

- `/experiments/main-thread?count=10000&seed=42&sort=timestamp&direction=desc`로 시작한다. 10만·100만 건은 count를 100000·1000000으로 바꾸며, 100만 건은 추가 시작을 선택한다.
- 각 규모는 독립된 새 브라우저 context 또는 세션에서 시작한다. 브라우저 캐시 정책을 기록하며, `cold`는 **Worker 생성 포함**이라는 뜻이고 빈 HTTP 캐시를 뜻하지 않는다.
- 데이터 준비 완료 후 전략별 측정 횟수를 **10회**로 선택한다. 기기·OS·throttling·DevTools·캐시 조건을 입력한다. 워밍업은 전략별 1회다.
- 탭을 활성 상태로 유지하고 다른 조작/실험을 중첩하지 않은 채 **정렬 비교하기**을 누른다. 실행은 전체 원본을 같은 정렬 기준으로 처리하며 탐색 검색/필터는 입력을 줄이지 않는다.
- 각 반복은 전략 순서를 순환한다. sync·microtask·Worker cold·Worker warm별 10개 측정 표본과 워밍업 1개, 총 44개가 있어야 한다.
- JSON·CSV를 모두 내려받는다. `buildCommit`이 선택한 커밋과 일치하고 `-dirty`가 없는지 확인한다. 모든 전략의 전체 결과 일치, 성공 상태, 표본별 오염 사유를 확인한다. 미지원 값은 null·사유로 남겨야 한다.
- 실패·중단·visibilitychange 표본은 원본을 보존하되 기본 통계에서 제외한다. 유효 표본이 전략별 10개 미만이면 그 시도를 보존하고 원인을 적은 후 다른 baselineId로 다시 실행한다. 실패한 실행을 조용히 제거하거나 유리한 표본만 고르지 않는다.

## 로컬 자동 수집

현재 `scripts/collect-baseline.mjs`는 이 저장소의 macOS 측정 환경용 CLI다. Playwright의 headless Chromium에서 순차 실행하고, 실제 시스템 정보와 자동화·캐시 한계를 기록한다. 수동 입력 반응 실험을 대신하는 것은 아니다.

깨끗한 코드 커밋에서 build/start를 마친 뒤 별도 터미널에서 실행한다.

```sh
npx playwright install chromium
node scripts/collect-baseline.mjs --output results/main-thread/1.1.0/실제-baselineId
python3 scripts/verify-baseline.py results/main-thread/1.1.0/실제-baselineId
```

출력은 규모별 JSON·CSV, manifest, 별도 trace 진단 실행이다. 동일 디렉터리는 재사용하지 않는다. 중간 실패 데이터도 보존한다. 자동화는 완료 여부를 1초 간격으로 확인하며, 다른 앱과 OS 부하는 통제하지 못한다.

## 규모별 측정표

| 규모 | sync | microtask | Worker cold | Worker warm | 조건 |
| --- | --- | --- | --- | --- | --- |
| 1만 | 유효 10회 이상 | 10회 이상 | 10회 이상 | 10회 이상 | seed 42, timestamp desc |
| 10만 | 10회 이상 | 10회 이상 | 10회 이상 | 10회 이상 | 동일 |
| 100만 | 10회 이상 | 10회 이상 | 10회 이상 | 10회 이상 | 명시적 시작, 메모리 주의 |

각 조건은 계산/완료 ms의 개별값·중앙값·최소·최대·표본 수, Long Task 지원/개수/합계, 실패·오염·순서·환경을 보존한다. 표본별 화면 갱신을 하지 않으므로 render는 미수집이다.

## trace 대조와 독립 검산

일반 실행은 tracing을 끄고 수집한다. 진단은 **별도 context·별도 실행**에서 DevTools trace를 켜고 수집하며 일반 표본과 합치지 않는다. 같은 버전의 100만 건을 10회씩 실행하고 User Timing의 completion 구간과 기록 duration을 대조한다. 메인 스레드 task와 Worker thread를 분리해 보며, native trace task 집합과 Long Tasks API 집합이 완전히 같다고 가정하지 않는다.

`verify-baseline.py`는 앱 통계 코드를 가져오지 않고 Python 표준 `statistics`로 중앙값·표본 수를 재계산하고 CSV와 JSON의 표본/단위를 대조한다. trace 진단에서도 User Timing duration과 메인 스레드 관측 범위를 검산한다. 원본 파일 SHA-256을 생성한다.

측정 구간과 한계는 [계측 계약](MEASUREMENT_BOUNDARIES.md)을 따른다. 코드·원본 결과 커밋의 영구 링크를 보고서에 남긴다. 큰 trace는 공개 전에 로컬 경로·개인정보 포함 여부를 검토한다. 별도로 배포하는 경우에만 실제 다운로드 URL·해시를 기록한다. 배포에서 측정했다면 실제 URL·배포 버전을 함께 기록하며, 로컬 주소를 공개 데모 주소로 부르지 않는다.
