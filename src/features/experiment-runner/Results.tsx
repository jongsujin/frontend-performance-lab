import type { Observation, NumericSummary, RunRecord } from "../../lib/runs/types";
import { summarizeSamples } from "../../lib/measurement/statistics";
import { isValidSample } from "./machine";

export function targetLabel(strategy: string, mode: string | null) { return strategy === "worker" ? `Worker ${mode}` : strategy === "microtask" ? "Promise Microtask" : "동기 처리"; }
function Statistic({ value }: { value: Observation<NumericSummary> }) {
  return value.status === "collected" ? <><strong>{value.value.median.toFixed(2)}</strong><br /><small>{value.value.min.toFixed(2)}–{value.value.max.toFixed(2)} · n={value.value.count}</small></> : <span title={value.reason}>미수집</span>;
}
function milliseconds(value: Observation<number>) { return value.status === "collected" ? value.value.toFixed(2) : `${value.status === "unsupported" ? "미지원" : "미수집"}: ${value.reason}`; }
export function Results({ record }: { record: RunRecord }) {
  const summary = summarizeSamples(record.samples, record.conditions.targets);
  return <section className="results" aria-label="실행 결과 통계">
    <h3>처리 시간과 완료 시간을 나눠 봅니다.</h3>
    <p className="muted">단위 ms · 중앙값 / 최소–최대 · 지표별 표본 수 n. 워밍업·실패·중단·오염 표본을 제외합니다. 화면 반영은 표본마다 수행하지 않아 미수집입니다.</p>
    <div className="table-scroll" role="region" aria-label="전략별 통계 (가로 스크롤 가능)" tabIndex={0}><table data-testid="statistics-table">
      <caption>유효 측정 표본에서 재계산한 통계 · 표시 소수점 2자리, 내보내기는 원본 정밀도 유지</caption>
      <thead><tr><th scope="col">실행 조건</th><th scope="col">유효 / 제외</th><th scope="col">계산 (ms)</th><th scope="col">완료 (ms)</th><th scope="col">화면 반영 (ms)</th></tr></thead>
      <tbody>{summary.map((item) => <tr key={`${item.strategy}/${item.workerMode}`}><th scope="row">{targetLabel(item.strategy, item.workerMode)}</th><td>{item.validSampleCount} / {item.excludedSampleCount}</td><td><Statistic value={item.computeMs} /></td><td><Statistic value={item.completionMs} /></td><td><Statistic value={item.renderMs} /></td></tr>)}</tbody>
    </table></div>
    <p className="muted">Worker cold 완료는 생성부터 수신까지, warm 완료는 준비된 Worker에 전송하기 직전부터 수신까지입니다. 내부 계산과 왕복 시간의 차이에는 전달·직렬화·큐 대기·콜백 등이 섞이며 순수 복사 시간이 아닙니다. 종합 점수나 p95를 만들지 않습니다.</p>
    <details><summary>원본 표본 {record.samples.length}개 확인</summary><div className="table-scroll" role="region" aria-label="원본 표본 (가로 스크롤 가능)" tabIndex={0}><table>
      <thead><tr><th scope="col">순서 / 반복</th><th scope="col">단계 / 조건</th><th scope="col">계산 ms</th><th scope="col">완료 ms</th><th scope="col">화면 ms</th><th scope="col">Long Task 수 / 합계 ms</th><th scope="col">상태 / 집계</th><th scope="col">제외·실패 사유</th></tr></thead>
      <tbody>{record.samples.map((sample) => <tr key={sample.sampleId}><td>{sample.sequence + 1} / {sample.iteration + 1}</td><td>{sample.phase} / {targetLabel(sample.strategy, sample.workerMode)}</td><td>{milliseconds(sample.timings.compute)}</td><td>{milliseconds(sample.timings.completion)}</td><td>{milliseconds(sample.timings.render)}</td><td>{sample.longTasks.status === "collected" ? `${sample.longTasks.value.count} / ${sample.longTasks.value.totalDurationMs.toFixed(2)}` : sample.longTasks.reason}</td><td>{sample.status} / {isValidSample(sample) ? "포함" : "제외"}</td><td>{[sample.phase === "warmup" ? "워밍업" : null, ...sample.contaminationReasons, sample.error].filter(Boolean).join(" · ") || "—"}</td></tr>)}</tbody>
    </table></div></details>
  </section>;
}
