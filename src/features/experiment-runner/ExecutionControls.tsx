"use client";

import Link from "next/link";
import { RunRepository } from "../../lib/storage/runs";
import { Results } from "./Results";
import { Downloads } from "./Downloads";
import { ResponsivenessProbe } from "./ResponsivenessProbe";
import { useEffect, useRef, useState } from "react";
import type { AnalyticsEvent } from "../../lib/dataset/types";
import type { RunRecord, RunState } from "../../lib/runs/types";
import type { ExperimentConditions } from "../../lib/url-state/parse";
import { DEFAULT_MANUAL_ENVIRONMENT, type ManualEnvironment } from "../../lib/measurement/environment";
import { DEFAULT_TARGETS, isValidSample } from "./machine";
import { ExperimentRunner } from "./runner";

export function ExecutionControls({ events, conditions, onBusy }: { events: readonly AnalyticsEvent[]; conditions: ExperimentConditions; onBusy: (busy: boolean) => void }) {
  const [runner] = useState(() => new ExperimentRunner());
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<RunState>("idle");
  const [record, setRecord] = useState<RunRecord | null>(null);
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState<{ runId: string; message: string; failed: boolean } | null>(null);
  const [repetitions, setRepetitions] = useState(5);
  const [manual, setManual] = useState<ManualEnvironment>(DEFAULT_MANUAL_ENVIRONMENT);
  const mounted = useRef(true);
  const busy = saving || ["preparing", "warming", "running", "collecting"].includes(state);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; runner.cancel(); onBusy(false); };
  }, [runner, onBusy]);
  async function start() {
    if (runner.busy || saving) return;
    setError(""); setRecord(null); onBusy(true);
    try {
      const value = await runner.run({
        events,
        conditions: { dataset: conditions.dataset, dashboard: conditions.dashboard, targets: DEFAULT_TARGETS, warmupsPerTarget: 1, repetitionsPerTarget: repetitions, workerTimeoutMs: 30_000 },
        manual,
        warnings: [`응답 체험이 있는 화면의 측정입니다. 시작 시 reduced-motion: ${matchMedia("(prefers-reduced-motion: reduce)").matches}`],
        onState: (next) => { if (mounted.current) setState(next); },
      });
      if (mounted.current) {
        setRecord(value); setSaving(true);
        setSaveState({ runId: value.runId, message: "실행 기록 저장 중…", failed: false });
        try { await new RunRepository().save(value); if (mounted.current) setSaveState({ runId: value.runId, message: "실행 기록을 이 브라우저에 저장했습니다.", failed: false }); }
        catch (cause) { if (mounted.current) setSaveState({ runId: value.runId, message: `저장하지 못했습니다. 현재 결과는 유지됩니다. JSON으로 내려받아 보관해 주세요. ${cause instanceof Error ? cause.message : ""}`, failed: true }); }
      }
    } catch (cause) {
      if (mounted.current) { setError(cause instanceof Error ? cause.message : String(cause)); setState("failed"); }
    } finally { if (mounted.current) { setSaving(false); onBusy(false); } }
  }
  function manualField(field: keyof ManualEnvironment, value: string) { setManual((previous) => ({ ...previous, [field]: value.trim() || null })); }
  const stateLabels: Record<RunState, string> = { idle: "실행 준비 완료", preparing: "입력 준비 중", warming: "워밍업 중", running: "측정 중", collecting: "결과 수집 중", completed: "측정 완료", failed: "실행 실패", cancelled: "실행 중단" };
  return <section className="execution-controls" aria-label="실행과 측정">
    <div className="execution-heading"><div><p className="eyebrow">LIVE EXPERIMENT</p><h2>실행 방식 비교</h2></div><span className="status">{events.length.toLocaleString("ko-KR")}건 · 4개 조건</span></div>
    <div className="execution-toolbar">
      <div className="field"><label htmlFor="repetitions">전략별 측정 횟수</label><select id="repetitions" disabled={busy} value={repetitions} onChange={(event) => setRepetitions(Number(event.target.value))}><option value="5">5회 (기본)</option><option value="10">10회 (보고서용)</option></select></div>
      <div className="execution-actions"><button className="primary-button" disabled={busy} onClick={start}>네 조건 비교 실행</button>{busy && <button onClick={() => runner.cancel()}>실행 중단</button>}<span role="status" data-testid="run-state" data-state={state}>{stateLabels[state]}</span></div>
    </div>
    <p className="execution-hint">전체 데이터 · {conditions.dashboard.sort.field === "timestamp" ? "이벤트 시각" : "Duration"} {conditions.dashboard.sort.direction === "asc" ? "오름차순" : "내림차순"} · 전략별 워밍업 1회 · {repetitions}회 측정 · 실행 중에는 아래 입력창을 사용해 보세요.</p>
    <details className="environment-settings"><summary>측정 환경 설정 <span>기기 · OS · 캐시</span></summary>
    <fieldset disabled={busy}>
      <legend>측정 환경</legend>
      <div className="field-grid">

        <div className="field"><label htmlFor="device">기기 설명</label><input id="device" maxLength={200} onChange={(event) => manualField("deviceDescription", event.target.value)} placeholder="미입력 시 미기록" /></div>
        <div className="field"><label htmlFor="os">운영체제</label><input id="os" maxLength={200} onChange={(event) => manualField("osDescription", event.target.value)} placeholder="미입력 시 미기록" /></div>
        <div className="field"><label htmlFor="throttling">Throttling 조건</label><input id="throttling" maxLength={200} onChange={(event) => manualField("throttling", event.target.value)} placeholder="예: 없음 / CPU 4×" /></div>
        <div className="field"><label htmlFor="devtools">DevTools 상태</label><select id="devtools" value={manual.devtools} onChange={(event) => setManual((value) => ({ ...value, devtools: event.target.value as ManualEnvironment["devtools"] }))}><option value="unknown">미기록</option><option value="closed">닫힘</option><option value="open">열림</option></select></div>
        <div className="field"><label htmlFor="cache">캐시 조건</label><input id="cache" maxLength={200} onChange={(event) => manualField("cacheConditions", event.target.value)} placeholder="미입력 시 미기록" /></div>
      </div>
    </fieldset></details>
    <div className="experiment-grid"><div className="comparison-workspace">
    {!record && <div className="comparison-empty"><span className="empty-chart" aria-hidden="true"><i /><i /><i /><i /></span><h3>{busy ? "동일한 입력으로 측정하고 있습니다" : "어떤 실행 방식이 다를까요?"}</h3><p>{busy ? "완료되면 네 조건의 결과를 한 번에 표시합니다." : "비교를 실행하면 이곳에 처리 시간과 전체 완료 시간이 표시됩니다."}</p><div className="strategy-tags"><span>동기</span><span>Promise</span><span>Worker cold</span><span>Worker warm</span></div></div>}
    {error && <p role="alert">{error}</p>}
    {record && <div data-testid="run-result">
      <Results record={record} />
      <p>기록 상태: {record.status} · 유효 측정 표본 {record.samples.filter(isValidSample).length}개 / 전체 {record.samples.length}개 (워밍업 포함)</p>
      {record.warnings.map((warning, index) => <p role="alert" key={index}>{warning}</p>)}
      {saveState?.runId === record.runId && <p role={saveState.failed ? "alert" : "status"} data-testid="save-state">{saveState.message}</p>}
      <Downloads record={record} /><p><Link href="/runs">실행 기록 보기 →</Link></p>
      <details className="result-method"><summary>측정값의 의미와 한계</summary><p className="muted">Long Task는 핵심 완료 구간과 겹치는 메인 스레드 작업 전체의 관측값입니다. Worker 계산 시간이나 TBT가 아닙니다. 화면 반영은 표본마다 수행하지 않아 미수집이며, 통계는 원본 유효 표본에서 재계산합니다. 기록은 현재 브라우저에만 저장됩니다.</p></details>
      <details><summary>원본 실행 기록 (ms)</summary><pre data-testid="run-record">{JSON.stringify(record, null, 2)}</pre></details>
    </div>}
    </div><ResponsivenessProbe /></div>
    <p className="execution-hint">Worker는 중단할 수 있습니다. 동기·Promise 계산 중에는 중단 버튼도 즉시 반응하지 못할 수 있습니다.</p>
  </section>;
}
