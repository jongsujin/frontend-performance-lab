"use client";
import { CodeWindow } from "../code/CodeWindow";

import Link from "next/link";
import { RunRepository } from "../../lib/storage/runs";
import { Results } from "./Results";
import { LearningInterpretation } from "../learning/LearningInterpretation";
import { Downloads } from "./Downloads";
import { ResponsivenessProbe } from "./ResponsivenessProbe";
import { useEffect, useRef, useState } from "react";
import type { AnalyticsEvent } from "../../lib/dataset/types";
import type { RunRecord, RunState } from "../../lib/runs/types";
import type { ExperimentConditions } from "../../lib/url-state/parse";
import { DEFAULT_MANUAL_ENVIRONMENT, type ManualEnvironment } from "../../lib/measurement/environment";
import { DEFAULT_TARGETS, isValidSample } from "./machine";
import { ExperimentRunner } from "./runner";
import type { Lesson } from "../../content/learning/catalog";
import { targetLabel } from "./Results";
import { eventCountLabel } from "../event-dashboard/ExperimentScenario";

export function ExecutionControls({ events, conditions, onBusy, lesson, prediction = null, pendingConditions = false }: { events: readonly AnalyticsEvent[]; conditions: ExperimentConditions; onBusy: (busy: boolean) => void; lesson?: Lesson; prediction?: number | null; pendingConditions?: boolean }) {
  const targets = lesson?.targets ?? DEFAULT_TARGETS;
  const [runner] = useState(() => new ExperimentRunner());
  const [saving, setSaving] = useState(false);
  const [state, setState] = useState<RunState>("idle");
  const [record, setRecord] = useState<RunRecord | null>(null);
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState<{ runId: string; message: string; failed: boolean } | null>(null);
  const repetitions = conditions.repetitions ?? 5;
  function changeRepetitions(value: string) {
    const url = new URL(window.location.href);
    url.searchParams.set("repetitions", value === "10" ? "10" : "5");
    window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }
  const [manual, setManual] = useState<ManualEnvironment>(DEFAULT_MANUAL_ENVIRONMENT);
  const mounted = useRef(true);
  const currentTarget = useRef<HTMLSpanElement>(null);
  const busy = saving || ["preparing", "warming", "running", "collecting"].includes(state);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; runner.cancel(); onBusy(false); };
  }, [runner, onBusy]);
  async function start() {
    if (runner.busy || saving || pendingConditions) return;
    setError(""); setRecord(null); onBusy(true);
    try {
      const value = await runner.run({
        events,
        conditions: { dataset: conditions.dataset, dashboard: conditions.dashboard, targets, warmupsPerTarget: 1, repetitionsPerTarget: repetitions, workerTimeoutMs: 30_000 },
        learningContext: lesson ? { lessonId: lesson.id, lessonVersion: lesson.version, prediction } : undefined,
        manual,
        warnings: [`응답 체험이 있는 화면의 측정입니다. 시작 시 reduced-motion: ${matchMedia("(prefers-reduced-motion: reduce)").matches}`],
        onState: (next) => { if (mounted.current) setState(next); },
        onSampleStart: (target, phase, iteration) => {
          if (currentTarget.current) currentTarget.current.textContent = `${targetLabel(target.strategy, target.workerMode)} · ${phase === "warmup" ? "워밍업" : `측정 ${iteration + 1}/${repetitions}`} · ${target.strategy === "worker" ? "Worker 스레드" : "메인 스레드"}`;
        },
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
  const changedSettings = !!record && (record.conditions.repetitionsPerTarget !== repetitions ||
    Object.keys(manual).some((field) => manual[field as keyof ManualEnvironment] !== record.environment[field as keyof ManualEnvironment]) ||
    (record.learningContext?.prediction ?? null) !== prediction);
  const repetitionField = <div className="field"><label htmlFor="repetitions">전략별 측정 횟수</label><select id="repetitions" disabled={busy || pendingConditions} value={repetitions} onChange={(event) => changeRepetitions(event.target.value)}><option value="5">5회 (기본)</option><option value="10">10회 (보고서용)</option></select></div>;
  const stateLabels: Record<RunState, string> = { idle: "실행 준비 완료", preparing: "입력 준비 중", warming: "워밍업 중", running: "측정 중", collecting: "결과 수집 중", completed: "측정 완료", failed: "실행 실패", cancelled: "비교 중단" };
  return <section className="execution-controls" aria-label="실행과 측정">
    <div className="execution-heading"><div><p className="eyebrow">{lesson ? "03 · 실행과 관찰" : "LIVE EXPERIMENT"}</p><h2>{lesson ? "실험하기" : "실행 방식 비교"}</h2></div><span className="status">{events.length.toLocaleString("ko-KR")}건 · {targets.length}개 조건</span></div>
    <div className="execution-toolbar">
      {!lesson && repetitionField}
      <div className="execution-actions"><button className="primary-button" data-testid="run-experiment" disabled={busy || pendingConditions} onClick={start}>{busy ? "정렬 비교 중…" : record ? changedSettings ? "변경한 설정으로 비교" : "같은 설정으로 다시 비교" : `${eventCountLabel(events.length)} 정렬 비교하기`}</button>{busy && <button onClick={() => runner.cancel()}>비교 중단</button>}<span role="status" data-testid="run-state" data-state={state}>{stateLabels[state]}</span></div>
    </div>
    {changedSettings && <p role="status" className="pending-conditions" data-testid="next-settings-changed">다음 실행 설정이 변경됐습니다. 아래 결과는 이전 실행 당시 설정으로 유지됩니다.</p>}
    <p className="execution-hint">다음 실행: 활동 기록 {eventCountLabel(events.length)}을 {conditions.dashboard.sort.field === "timestamp" ? "발생 시각" : "이벤트에 기록된 시간값"} {conditions.dashboard.sort.direction === "asc" ? "오름차순" : "내림차순"}으로 정렬합니다. 각 방식을 1회 준비 실행한 뒤 {repetitions}회 측정합니다. 비교 중에는 입력창에 글자를 적어 보세요.</p>
    <details className="strategy-explainer"><summary>어떤 정렬 방식을 비교하나요?</summary><dl><div><dt>동기 처리</dt><dd>메인 스레드에서 바로 정렬합니다.</dd></div>{targets.some((target) => target.strategy === "microtask") && <div><dt>Promise Microtask</dt><dd>정렬을 콜백으로 예약합니다. 계산은 같은 메인 스레드에서 실행합니다.</dd></div>}{targets.some((target) => target.strategy === "worker") && <><div><dt>Worker cold</dt><dd>별도 Worker를 새로 만들어 정렬합니다. 전체 완료 시간에 생성·준비가 포함됩니다.</dd></div><div><dt>Worker warm</dt><dd>준비된 Worker에 정렬을 요청합니다. 메시지 전달 비용은 남습니다.</dd></div></>}</dl></details>
    <p className="sample-progress" hidden={!busy}>현재 실행 조건: <span ref={currentTarget} data-testid="current-target">준비 중</span></p>
    <details className="environment-settings"><summary>측정 환경 설정 <span>기기 · OS · 캐시</span></summary>
    <fieldset disabled={busy}>
      <legend>측정 환경</legend><p className="muted">기기·OS 등 개인 환경 정보는 URL로 복원하지 않습니다. 실행 전에 현재 환경을 확인하고 입력해 주세요.</p>
      {lesson && repetitionField}
      <div className="field-grid">

        <div className="field"><label htmlFor="device">기기 설명</label><input id="device" maxLength={200} onChange={(event) => manualField("deviceDescription", event.target.value)} placeholder="미입력 시 미기록" /></div>
        <div className="field"><label htmlFor="os">운영체제</label><input id="os" maxLength={200} onChange={(event) => manualField("osDescription", event.target.value)} placeholder="미입력 시 미기록" /></div>
        <div className="field"><label htmlFor="throttling">Throttling 조건</label><input id="throttling" maxLength={200} onChange={(event) => manualField("throttling", event.target.value)} placeholder="예: 없음 / CPU 4×" /></div>
        <div className="field"><label htmlFor="devtools">DevTools 상태</label><select id="devtools" value={manual.devtools} onChange={(event) => setManual((value) => ({ ...value, devtools: event.target.value as ManualEnvironment["devtools"] }))}><option value="unknown">미기록</option><option value="closed">닫힘</option><option value="open">열림</option></select></div>
        <div className="field"><label htmlFor="cache">캐시 조건</label><input id="cache" maxLength={200} onChange={(event) => manualField("cacheConditions", event.target.value)} placeholder="미입력 시 미기록" /></div>
      </div>
    </fieldset></details>
    {lesson && <aside className="observation-prompt"><strong>관찰할 것</strong><p>{lesson.observe}</p></aside>}
    <div className="experiment-grid"><div className="comparison-workspace">
    {!record && !lesson && <div className="comparison-empty"><span className="empty-chart" aria-hidden="true"><i /><i /><i /><i /></span><h3>{busy ? "동일한 입력으로 측정하고 있습니다" : "실행한 뒤 예상과 비교해 보세요"}</h3><p>{busy ? `완료되면 ${targets.length}개 조건의 결과와 해석을 표시합니다.` : "처리 시간과 전체 완료 시간을 비교할 수 있습니다."}</p><div className="strategy-tags">{targets.map((target) => <span key={`${target.strategy}/${target.workerMode}`}>{targetLabel(target.strategy, target.workerMode)}</span>)}</div></div>}
    {error && <p role="alert">{error}</p>}
    {record && <div data-testid="run-result">
      <Results record={record} showInterpretation={!lesson} compact={!!lesson} />
      <p>기록 상태: {record.status} · 유효 측정 표본 {record.samples.filter(isValidSample).length}개 / 전체 {record.samples.length}개 (워밍업 포함)</p>
      {record.warnings.map((warning, index) => <p role="alert" key={index}>{warning}</p>)}
      {saveState?.runId === record.runId && <p role={saveState.failed ? "alert" : "status"} data-testid="save-state">{saveState.message}</p>}
      <Downloads record={record} /><p><Link href="/runs">실행 기록 보기 →</Link></p>
      <details className="result-method"><summary>측정값의 의미와 한계</summary><p className="muted">Long Task는 핵심 완료 구간과 겹치는 메인 스레드 작업 전체의 관측값입니다. Worker 계산 시간이나 TBT가 아닙니다. 화면 반영은 표본마다 수행하지 않아 미수집이며, 통계는 원본 유효 표본에서 재계산합니다. 기록은 현재 브라우저에만 저장됩니다.</p></details>
      <details><summary>원본 실행 기록 (ms)</summary><CodeWindow filename="run-record.json" language="JSON" source={JSON.stringify(record, null, 2)} testId="run-record" /></details>
    </div>}
    </div>{!lesson ? <ResponsivenessProbe /> : !record && <details className="probe-disclosure" open={busy || undefined}><summary>계산 중 입력 반응 살펴보기</summary><ResponsivenessProbe /></details>}</div>
    {lesson && record && <LearningInterpretation record={record} />}
    <p className="execution-hint">{targets.some((target) => target.strategy === "worker") && "Worker는 중단할 수 있습니다. "}동기·Promise 계산 중에는 중단 버튼도 즉시 반응하지 못할 수 있습니다.</p>
  </section>;
}
