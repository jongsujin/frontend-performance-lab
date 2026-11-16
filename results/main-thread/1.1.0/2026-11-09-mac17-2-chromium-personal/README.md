# main-thread@1.1.0 기준 실행

- baselineId: `2026-11-09-mac17-2-chromium-personal`
- 실제 코드 (수집 당시 해시, 링크는 동일 트리의 재작성 커밋): [`779dcc4`](https://github.com/jongsujin/frontend-performance-lab/commit/a032b6f8a0778acb6c013928e7d7cd47c15feb94) · 깨끗한 production 빌드, dirty 없음
- 수집: 2026-11-09T04:48:44.405Z → 2026-11-09T04:50:19.894Z
- 환경: macOS 26.5.1, Mac17,2, arm64, 16 GiB, 10 logical CPUs, AC 전원
- 브라우저: Chromium 158.0.8127.18, headless Playwright. DevTools UI 닫힘, CPU rate 1, network emulation 없음, reduced-motion false
- 규모마다 새 context, seed 42, timestamp desc. 준비/복원/기준 검증은 핵심 구간에서 분리. HTTP 캐시는 cold Worker와 별개이며 워밍업 뒤 자산이 캐시될 수 있음
- 일반 실행: 규모별 네 조건의 워밍업 1회 + 측정 10회. 총 **120개 유효 측정 표본**, 실패/중단/오염 없음
- 진단: tracing을 켠 100만 건 **40개 측정 표본**을 별도로 보관하고 일반 통계에 합치지 않음

## 일반 실행: 중앙값 (최소–최대), ms

| 이벤트 수 | 조건 | 계산 ms | 완료 ms | n |
| --- | --- | --- | --- | --- |
| 10,000 | 동기 | 1.55 (1.40–1.70) | 1.55 (1.40–1.70) | 10 |
| 10,000 | Promise | 1.50 (1.30–1.70) | 1.50 (1.30–1.70) | 10 |
| 10,000 | Worker cold | 1.80 (1.60–2.00) | 11.20 (10.40–12.50) | 10 |
| 10,000 | Worker warm | 1.65 (1.40–2.30) | 7.15 (6.60–8.50) | 10 |
| 100,000 | 동기 | 19.75 (19.40–20.40) | 19.75 (19.50–20.40) | 10 |
| 100,000 | Promise | 19.60 (19.50–20.40) | 19.60 (19.50–20.50) | 10 |
| 100,000 | Worker cold | 23.25 (22.80–24.90) | 90.80 (88.90–95.00) | 10 |
| 100,000 | Worker warm | 21.15 (20.70–22.30) | 83.30 (79.20–86.10) | 10 |
| 1,000,000 | 동기 | 305.60 (301.20–338.70) | 305.70 (301.30–338.70) | 10 |
| 1,000,000 | Promise | 302.25 (297.20–337.20) | 302.25 (297.20–337.20) | 10 |
| 1,000,000 | Worker cold | 368.70 (353.60–402.20) | 1294.05 (1258.70–1604.20) | 10 |
| 1,000,000 | Worker warm | 370.70 (345.40–406.70) | 1261.95 (1152.50–1393.60) | 10 |

JSON 원본: [1만](10000.json), [10만](100000.json), [100만](1000000.json). CSV 원본: [1만](10000.csv), [10만](100000.csv), [100만](1000000.csv). 환경과 실행 ID는 [manifest](manifest.json), 독립 검산은 [verification](verification.json), 해시는 [SHA256SUMS](SHA256SUMS)에 있다.

100만 건의 일반 실행에서 sync·microtask는 각 측정 표본에 메인 Long Task 1개, Worker cold/warm은 각 2개가 관측되었다. Worker를 사용했다고 메인 스레드 작업이 없어지지는 않았다. 이 실험은 객체 배열의 structured clone·결과 반환을 포함하며, 각 부가 비용의 원인별 시간을 따로 분해하지 않았다. 계산·완료 시간을 입력 응답성 개선율로 바꿔 해석하지 않는다.

## 별도 trace와 재계산

진단 실행의 표본 원본: [JSON](trace-1000000.json), [CSV](trace-1000000.csv). Chrome trace 압축 파일은 2026-11-16 공개 준비 과정에서 Release와 함께 삭제했으며 현재 다운로드를 제공하지 않는다. manifest의 `traceAsset` URL·해시·크기는 수집 당시 기록으로 보존하며 유효한 다운로드 안내가 아니다. JSON·CSV·당시 검산 결과와 해시는 변경하지 않았다.

아래 검산 명령은 로컬에 원래 `trace-1000000.chrome.json.gz`를 보유한 경우 전체 실행할 수 있다. 새 clone에는 trace 파일이 없으므로 전체 trace 대조를 실행할 수 없다. 검산 스크립트는 파일을 자동 다운로드하지 않는다. 새 수집과 검산은 [재현 절차](../../../../docs/EXPERIMENT_PROTOCOL.md)를 따른다. 커밋 해시 대응은 [이력 재작성 안내](../../../../docs/HISTORY_REWRITE.md)에 있다.

```sh
python3 scripts/verify-baseline.py results/main-thread/1.1.0/2026-11-09-mac17-2-chromium-personal
```

Python 표준 `statistics`로 앱 코드와 독립적으로 중앙값·표본 수를 재계산했고 CSV/JSON의 176개 표본(워밍업 포함)을 대조했다. 별도 trace의 44개 completion User Timing duration과 메인 스레드 task 관측 범위도 일치했다. native trace task와 Long Tasks API가 같은 집합이라고 가정하지 않는다.

## 적용 한계

- 한 기기의 headless·자동화 환경이다. 실제 사용자의 입력 지연을 계량하지 않았으며 브라우저/기기 순위나 일반 성능 개선율이 아니다.
- 다른 데스크톱 앱과 OS 부하는 통제하지 못했다. 순환 순서를 사용했지만 열·GC·JIT·스케줄링 영향을 제거했다고 주장하지 않는다.
- 입력 체험 UI의 frame 표시와 계측·자동화의 부가 비용이 포함된다. 결과 표는 실행 종료 후 갱신하며 표본별 render는 미수집이다.
- 표본 10개의 중앙값/범위만 제시한다. p95·종합 점수를 만들지 않는다. trace 실행은 일반 값과 혼합하지 않는다.
- 로컬 `127.0.0.1:3100` production 실행이며 공개 호스팅 방문자의 결과와 구분한다.

[재현 절차](../../../../docs/EXPERIMENT_PROTOCOL.md), [계측 계약](../../../../docs/MEASUREMENT_BOUNDARIES.md)을 따른다. 재실행은 새 baselineId에 보관하며 기존 원본을 덮어쓰지 않는다.
