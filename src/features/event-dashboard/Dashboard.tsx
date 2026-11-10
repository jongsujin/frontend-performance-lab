"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { filterEvents, sortEvents, summarizeEvents } from "../../lib/dataset/operations";
import type { AnalyticsEvent } from "../../lib/dataset/types";
import { parseConditions, type ExperimentConditions } from "../../lib/url-state/parse";
import { serializeConditions } from "../../lib/url-state/serialize";
import { EventTable } from "./EventTable";
import { Filters } from "./Filters";
import { PAGE_SIZE, Pagination } from "./Pagination";
import { Summary } from "./Summary";
import { useDataset } from "./useDataset";
import { ExperimentPanel } from "../experiment-runner/ExperimentPanel";
import { type Lesson, lessonPath } from "../../content/learning/catalog";
import { LearningHeader } from "../learning/LearningHeader";
import { LessonIntroduction } from "../learning/LessonIntroduction";
import { ExperimentScenario } from "./ExperimentScenario";

function PagedResults({ events }: { events: readonly AnalyticsEvent[] }) {
  const [page, setPage] = useState(1);
  return <>
    <Pagination page={page} count={events.length} onChange={setPage} />
    {events.length ? <EventTable events={events.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)} /> : <p className="empty-state" role="status">일치하는 이벤트가 없습니다. 검색어나 유형을 변경해 주세요.</p>}
  </>;
}

function PreparedDataset({ conditions, onBusy, view, lesson, prediction, pendingConditions }: { conditions: ExperimentConditions; onBusy: (busy: boolean) => void; view: "compare" | "explore"; lesson?: Lesson; prediction: number | null; pendingConditions: boolean }) {
  const dataset = useDataset(conditions.dataset);
  const { search, eventType, sort } = conditions.dashboard;
  const { field, direction } = sort;
  const filtered = useMemo(() => dataset.events ? filterEvents(dataset.events, { search, eventType }) : [], [dataset.events, search, eventType]);
  const summary = useMemo(() => summarizeEvents(filtered), [filtered]);
  const sorted = useMemo(() => sortEvents(filtered, { field, direction }), [filtered, field, direction]);
  if (dataset.status === "loading") return <div className="empty-state" role="status">데이터 준비 중… 생성이 끝나면 이벤트를 표시합니다.</div>;
  if (dataset.status === "failed") return <div className="empty-state"><p role="alert">{dataset.error}</p><button type="button" onClick={dataset.retry}>데이터 준비 재시도</button></div>;
  return <section aria-label="데이터 탐색 결과">
    <p className="dataset-status" role="status">데이터 준비 완료 · {conditions.dataset.count.toLocaleString("ko-KR")}건 · {view === "compare" ? "아래 정렬 비교 버튼을 누르면 시작합니다." : "기록을 탐색하거나 조건을 바꿔 보세요."}</p>
    <div hidden={view !== "compare"}><ExperimentPanel key={serializeConditions({ ...conditions, repetitions: 5 })} events={dataset.events} conditions={conditions} onBusy={onBusy} lesson={lesson} prediction={prediction} pendingConditions={pendingConditions} /></div>
    <div hidden={view !== "explore"} className="exploration-panel">
    <Summary summary={summary} totalCount={dataset.events.length} />
    <PagedResults key={serializeConditions(conditions)} events={sorted} /></div>
  </section>;
}

export function Dashboard({ lesson, children, embedded = false }: { lesson?: Lesson; children?: ReactNode; embedded?: boolean }) {
  const query = useSearchParams();
  const conditions = parseConditions(query);
  const canonical = serializeConditions(conditions);
  const datasetKey = `${conditions.dataset.generatorVersion}/${conditions.dataset.seed}/${conditions.dataset.count}`;
  const [approvedDataset, setApprovedDataset] = useState<string | null>(null);
  const [shareStatus, setShareStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingConditions, setPendingConditions] = useState(false);
  const [view, setView] = useState<"compare" | "explore">("compare");
  const [prediction, setPrediction] = useState<number | null>(null);
  const path = lesson ? lessonPath(lesson.id) : "/experiments/main-thread";
  const requiresApproval = conditions.dataset.count === 1_000_000 && approvedDataset !== datasetKey;
  function apply(value: ExperimentConditions) {
    const encoded = serializeConditions(value);
    if (encoded !== canonical) window.history.pushState(null, "", `${path}?${encoded}`);
    setShareStatus("");
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}?${canonical}`);
      setShareStatus("현재 조건 링크를 복사했습니다.");
    } catch {
      setShareStatus("링크 복사를 사용할 수 없습니다. 아래 조건 링크를 길게 누르거나 우클릭해 복사해 주세요.");
    }
  }
  return <div className={lesson ? "lesson-dashboard" : undefined}>
    {!embedded && <LearningHeader />}
    {lesson && <LessonIntroduction lesson={lesson} embedded={embedded} onExperiment={() => setView("compare")} />}
    {lesson ? <details className="measurement-note"><summary>실험 데이터: 쇼핑몰 활동 기록</summary><ExperimentScenario /></details> : <ExperimentScenario primary />}
    {!lesson && <p className="muted">개념부터 배우고 싶다면 <Link href="/">CS 주제 선택</Link>에서 학습 실험을 시작하세요.</p>}
    <nav className="workspace-nav" aria-label="작업 화면"><button type="button" aria-pressed={view === "compare"} onClick={() => setView("compare")}>실행 비교</button><button type="button" aria-pressed={view === "explore"} onClick={() => setView("explore")}>데이터 탐색</button><Link href="/runs">실행 기록</Link></nav>
    <div className={lesson ? "lesson-setup" : undefined}>
    {lesson && <details className="prediction-disclosure"><summary>실행 전 예상해 보기</summary><fieldset className="prediction-panel" disabled={busy}><legend>02 · 실행 전 예상 <span>선택 사항</span></legend><p>{lesson.predictionQuestion}</p><div className="prediction-options">{lesson.predictions.map((choice, index) => <label key={choice}><input type="radio" name="prediction" value={index} checked={prediction === index} onChange={() => setPrediction(index)} />{choice}</label>)}</div><p className="muted">배운 개념으로 먼저 예상해 보세요. 선택하지 않아도 아래 실험을 바로 실행할 수 있습니다.</p></fieldset></details>}
    <fieldset disabled={busy} className="dashboard-settings"><legend className="sr-only">데이터·탐색 조건</legend><Filters key={canonical} conditions={conditions} onApply={apply} view={view} targetCount={lesson?.targets.length} pending={pendingConditions} onPendingChange={setPendingConditions} /></fieldset>
    </div>
    {pendingConditions && <p className="pending-conditions" role="status" data-testid="pending-conditions">새 조건이 아직 적용되지 않았습니다. 데이터 준비 또는 탐색 조건 적용 버튼을 누른 뒤 정렬을 비교하세요.</p>}
    <div className="share-controls"><button type="button" onClick={copyLink}>현재 조건 링크 복사</button><a href={`?${canonical}`}>조건 공유 링크</a><p role="status">{shareStatus}</p></div>
    <div id="lesson-experiment" tabIndex={-1} />
    {requiresApproval ? <section className="empty-state" aria-label="대규모 데이터 확인"><h2>100만 건 데이터 준비</h2><p>데이터 생성·전달·탐색에 많은 메모리와 시간이 필요하며 기기에 따라 화면 반응이 늦어질 수 있습니다.</p><button type="button" className="primary-button" onClick={() => setApprovedDataset(datasetKey)}>100만 건 준비 시작</button></section> : <PreparedDataset key={datasetKey} conditions={conditions} onBusy={setBusy} view={view} lesson={lesson} prediction={prediction} pendingConditions={pendingConditions} />}
    <details className="measurement-note"><summary>측정 범위와 데이터 생성 방법</summary><p>데이터 생성은 준비용 Worker에서 수행합니다. 데이터 탐색의 필터·정렬·표시 비용은 비교 측정에 포함하지 않습니다. 비교 실행은 준비한 전체 데이터를 사용합니다.</p><p className="muted">생성기: {conditions.dataset.generatorVersion} · 고정 기준 시각: 2025-01-01 UTC · 동률은 이벤트 ID 오름차순</p></details>
    {children}
  </div>;
}
