"use client";
import { useState } from "react";
import type { Observation, NumericSummary, RunRecord } from "../../lib/runs/types";
import { summarizeSamples } from "../../lib/measurement/statistics";
import { isValidSample } from "./machine";
import { LearningInterpretation } from "../learning/LearningInterpretation";

export function targetLabel(strategy: string, mode: string | null) { return strategy === "worker" ? `Worker ${mode}` : strategy === "microtask" ? "Promise Microtask" : "동기 처리"; }
function Statistic({ value }: { value: Observation<NumericSummary> }) {
  return value.status === "collected" ? <><strong>{value.value.median.toFixed(2)}</strong><br /><small>{value.value.min.toFixed(2)}–{value.value.max.toFixed(2)} · n={value.value.count}</small></> : <span title={value.reason}>미수집</span>;
}
function milliseconds(value: Observation<number>) { return value.status === "collected" ? value.value.toFixed(2) : `${value.status === "unsupported" ? "미지원" : "미수집"}: ${value.reason}`; }
export function Results({ record, showInterpretation = true, compact = false }: { record: RunRecord; showInterpretation?: boolean; compact?: boolean }) {
  const [metric, setMetric] = useState<"computeMs" | "completionMs">("completionMs");
  const summary = summarizeSamples(record.samples, record.conditions.targets);
  const maximum = Math.max(0, ...summary.map((item) => item[metric].status === "collected" ? item[metric].value.median : 0));
  return <section className="results" aria-label="실행 결과 통계">
    <div className="results-heading"><div><p className="eyebrow">{compact ? "04 · 결과" : "RESULTS · ms"}</p><h3>정렬 방식별 측정 결과</h3></div><label className="metric-selector">비교 지표<select aria-label="비교 지표" value={metric} onChange={(event) => setMetric(event.target.value as "computeMs" | "completionMs")}><option value="completionMs">전체 완료 시간 · 결과를 받을 때까지</option><option value="computeMs">계산 시간 · 정렬 작업만</option></select></label></div>
    <aside className="recorded-conditions" data-testid="recorded-conditions" aria-label="이 결과의 실행 당시 설정"><strong>이 결과의 실행 당시 설정</strong><p>{record.conditions.dataset.count.toLocaleString("ko-KR")}건 · seed {record.conditions.dataset.seed} · {record.conditions.dashboard.sort.field === "timestamp" ? "발생 시각" : "지속 시간"} {record.conditions.dashboard.sort.direction === "asc" ? "오름차순" : "내림차순"} · 조건별 워밍업 {record.conditions.warmupsPerTarget}회 / 측정 {record.conditions.repetitionsPerTarget}회</p><p>{record.conditions.targets.map((target) => targetLabel(target.strategy, target.workerMode)).join(" · ")}</p><details><summary>기록된 측정 환경</summary><p>기기: {record.environment.deviceDescription ?? "미기록"} · OS: {record.environment.osDescription ?? "미기록"} · throttling: {record.environment.throttling ?? "미기록"} · DevTools: {{ unknown: "미기록", open: "열림", closed: "닫힘" }[record.environment.devtools]} · 캐시: {record.environment.cacheConditions ?? "미기록"}</p><p>이전 실행의 기록이며 현재 기기 상태를 보장하지 않습니다.</p></details></aside>
    <p className="muted">반복 실행 결과를 중앙값으로 요약했습니다. 짧을수록 해당 구간이 빨리 끝났습니다. 준비 실행·실패·중단·오염 표본은 제외합니다.</p>
    <div className="strategy-chart" aria-label={`${metric === "computeMs" ? "계산" : "전체 완료"} 시간 중앙값 비교`}>
      {summary.map((item) => { const value = item[metric]; const color = item.strategy === "sync" ? 0 : item.strategy === "microtask" ? 1 : item.workerMode === "cold" ? 2 : 3; return <div className="chart-row" key={`${item.strategy}/${item.workerMode}`}><span className="chart-label">{targetLabel(item.strategy, item.workerMode)}</span><div className="chart-track" aria-hidden="true">{value.status === "collected" && <span className={`chart-bar strategy-${color}`} style={{ width: `${maximum > 0 ? value.value.median / maximum * 100 : 0}%` }} />}</div><span className="chart-value">{value.status === "collected" ? <><strong>{value.value.median.toFixed(2)}</strong> ms<small>n={value.value.count}</small></> : <span title={value.reason}>— · 미수집</span>}</span></div>; })}
    </div>
    <p className="chart-footnote">현재 브라우저의 실행 결과입니다. 기기 간 성능 순위나 입력 응답성 점수가 아닙니다.</p>
    <aside className="result-reading"><h4>결과를 읽는 순서</h4><ol><li><strong>전체 완료 시간:</strong> 정렬을 요청해 결과를 받을 때까지입니다. 짧을수록 이 구간이 빨리 끝났습니다.</li><li><strong>계산 시간:</strong> 정렬 계산 자체의 시간입니다. Worker는 전체 완료 시간과 따로 비교해 보세요.</li><li><strong>입력 반응:</strong> 글자를 입력할 때 어땠는지 떠올려 보세요. 위 숫자가 입력 지연 시간을 나타내지는 않습니다.</li></ol></aside>
    {showInterpretation && <LearningInterpretation record={record} />}
    <details className="measurement-details" open={compact ? undefined : true}><summary>상세 수치와 원본 표본</summary>
    <h4>상세 수치 <span>중앙값 / 최소–최대 · 표본 수 n</span></h4>
    <div className="table-scroll" role="region" aria-label="전략별 통계 (가로 스크롤 가능)" tabIndex={0}><table data-testid="statistics-table">
      <caption>유효 측정 표본에서 재계산한 통계 · 표시 소수점 2자리, 내보내기는 원본 정밀도 유지</caption>
      <thead><tr><th scope="col">실행 조건</th><th scope="col">유효 / 제외</th><th scope="col">계산 (ms)</th><th scope="col">완료 (ms)</th><th scope="col">화면 반영 (ms)</th></tr></thead>
      <tbody>{summary.map((item) => <tr key={`${item.strategy}/${item.workerMode}`}><th scope="row">{targetLabel(item.strategy, item.workerMode)}</th><td>{item.validSampleCount} / {item.excludedSampleCount}</td><td><Statistic value={item.computeMs} /></td><td><Statistic value={item.completionMs} /></td><td><Statistic value={item.renderMs} /></td></tr>)}</tbody>
    </table></div>
    <details><summary>계산·완료·화면 반영의 차이</summary><p className="muted">화면 반영은 표본마다 수행하지 않아 미수집입니다. Worker cold 완료는 생성부터 수신까지, warm 완료는 준비된 Worker에 전송하기 직전부터 수신까지입니다. 내부 계산과 왕복 시간의 차이에는 전달·직렬화·큐 대기·콜백 등이 섞이며 순수 복사 시간이 아닙니다. 종합 점수나 p95를 만들지 않습니다.</p></details>
    <details><summary>원본 표본 {record.samples.length}개 확인</summary><div className="table-scroll" role="region" aria-label="원본 표본 (가로 스크롤 가능)" tabIndex={0}><table>
      <thead><tr><th scope="col">순서 / 반복</th><th scope="col">단계 / 조건</th><th scope="col">계산 ms</th><th scope="col">완료 ms</th><th scope="col">화면 ms</th><th scope="col">Long Task 수 / 합계 ms</th><th scope="col">상태 / 집계</th><th scope="col">제외·실패 사유</th></tr></thead>
      <tbody>{record.samples.map((sample) => <tr key={sample.sampleId}><td>{sample.sequence + 1} / {sample.iteration + 1}</td><td>{sample.phase} / {targetLabel(sample.strategy, sample.workerMode)}</td><td>{milliseconds(sample.timings.compute)}</td><td>{milliseconds(sample.timings.completion)}</td><td>{milliseconds(sample.timings.render)}</td><td>{sample.longTasks.status === "collected" ? `${sample.longTasks.value.count} / ${sample.longTasks.value.totalDurationMs.toFixed(2)}` : sample.longTasks.reason}</td><td>{sample.status} / {isValidSample(sample) ? "포함" : "제외"}</td><td>{[sample.phase === "warmup" ? "워밍업" : null, ...sample.contaminationReasons, sample.error].filter(Boolean).join(" · ") || "—"}</td></tr>)}</tbody>
    </table></div></details>
    </details>
  </section>;
}
