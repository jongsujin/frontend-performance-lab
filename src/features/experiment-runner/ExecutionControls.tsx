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
  return <section className="execution-controls" aria-label="실행과 측정">
    <p className="eyebrow">03 / 실행과 측정</p>
    <h2>같은 입력으로 네 가지 조건을 비교합니다.</h2>
    <p>동기 · Promise Microtask · Worker cold · Worker warm을 순환 순서로 실행합니다. 각각 워밍업 1회를 거치며, 탐색 필터와 무관하게 준비한 전체 데이터를 같은 정렬 기준으로 비교합니다.</p>
    <p className="muted">Worker는 중단할 수 있습니다. 동기·Promise 계산 중에는 중단 버튼도 즉시 반응하지 못할 수 있습니다. 결과 표는 실행이 끝난 뒤에만 갱신합니다.</p>
    <fieldset disabled={busy}>
      <legend>측정 환경</legend>
      <div className="field-grid">
        <div className="field"><label htmlFor="repetitions">전략별 측정 횟수</label><select id="repetitions" value={repetitions} onChange={(event) => setRepetitions(Number(event.target.value))}><option value="5">5회 (기본)</option><option value="10">10회 (보고서용)</option></select></div>
        <div className="field"><label htmlFor="device">기기 설명</label><input id="device" maxLength={200} onChange={(event) => manualField("deviceDescription", event.target.value)} placeholder="미입력 시 미기록" /></div>
        <div className="field"><label htmlFor="os">운영체제</label><input id="os" maxLength={200} onChange={(event) => manualField("osDescription", event.target.value)} placeholder="미입력 시 미기록" /></div>
        <div className="field"><label htmlFor="throttling">Throttling 조건</label><input id="throttling" maxLength={200} onChange={(event) => manualField("throttling", event.target.value)} placeholder="예: 없음 / CPU 4×" /></div>
        <div className="field"><label htmlFor="devtools">DevTools 상태</label><select id="devtools" value={manual.devtools} onChange={(event) => setManual((value) => ({ ...value, devtools: event.target.value as ManualEnvironment["devtools"] }))}><option value="unknown">미기록</option><option value="closed">닫힘</option><option value="open">열림</option></select></div>
        <div className="field"><label htmlFor="cache">캐시 조건</label><input id="cache" maxLength={200} onChange={(event) => manualField("cacheConditions", event.target.value)} placeholder="미입력 시 미기록" /></div>
      </div>
    </fieldset>
    <ResponsivenessProbe />
    <div className="execution-actions"><button className="primary-button" disabled={busy} onClick={start}>네 조건 비교 실행</button><button disabled={!busy} onClick={() => runner.cancel()}>실행 중단</button><span role="status" data-testid="run-state">실행 상태: {state}</span></div>
    {error && <p role="alert">{error}</p>}
    {record && <div data-testid="run-result">
      <p>기록 상태: {record.status} · 유효 측정 표본 {record.samples.filter(isValidSample).length}개 / 전체 {record.samples.length}개 (워밍업 포함)</p>
      {record.warnings.map((warning, index) => <p role="alert" key={index}>{warning}</p>)}
      {saveState?.runId === record.runId && <p role={saveState.failed ? "alert" : "status"} data-testid="save-state">{saveState.message}</p>}
      <Downloads record={record} /><p><Link href="/runs">실행 기록 보기 →</Link></p>
      <Results record={record} />
      <p className="muted">Long Task는 핵심 완료 구간과 겹치는 메인 스레드 작업 전체의 관측값입니다. Worker 계산 시간이나 TBT가 아닙니다. 화면 반영은 표본마다 수행하지 않아 미수집이며, 통계는 원본 유효 표본에서 재계산합니다. 기록은 현재 브라우저에만 저장됩니다.</p>
      <details><summary>원본 실행 기록 (ms)</summary><pre data-testid="run-record">{JSON.stringify(record, null, 2)}</pre></details>
    </div>}
  </section>;
}
