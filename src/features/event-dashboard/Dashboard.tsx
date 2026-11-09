"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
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
import { ExecutionControls } from "../experiment-runner/ExecutionControls";

function PagedResults({ events }: { events: readonly AnalyticsEvent[] }) {
  const [page, setPage] = useState(1);
  return <>
    <Pagination page={page} count={events.length} onChange={setPage} />
    {events.length ? <EventTable events={events.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)} /> : <p className="empty-state" role="status">일치하는 이벤트가 없습니다. 검색어나 유형을 변경해 주세요.</p>}
  </>;
}

function PreparedDataset({ conditions, onBusy }: { conditions: ExperimentConditions; onBusy: (busy: boolean) => void }) {
  const dataset = useDataset(conditions.dataset);
  const { search, eventType, sort } = conditions.dashboard;
  const { field, direction } = sort;
  const filtered = useMemo(() => dataset.events ? filterEvents(dataset.events, { search, eventType }) : [], [dataset.events, search, eventType]);
  const summary = useMemo(() => summarizeEvents(filtered), [filtered]);
  const sorted = useMemo(() => sortEvents(filtered, { field, direction }), [filtered, field, direction]);
  if (dataset.status === "loading") return <div className="empty-state" role="status">데이터 준비 중… 생성이 끝나면 이벤트를 표시합니다.</div>;
  if (dataset.status === "failed") return <div className="empty-state"><p role="alert">{dataset.error}</p><button type="button" onClick={dataset.retry}>데이터 준비 재시도</button></div>;
  return <section aria-label="데이터 탐색 결과">
    <p className="dataset-status" role="status">데이터 준비 완료 · seed {conditions.dataset.seed} · {conditions.dataset.count.toLocaleString("ko-KR")}건</p>
    <ExecutionControls key={serializeConditions(conditions)} events={dataset.events} conditions={conditions} onBusy={onBusy} />
    <Summary summary={summary} totalCount={dataset.events.length} />
    <PagedResults key={serializeConditions(conditions)} events={sorted} />
  </section>;
}

export function Dashboard() {
  const query = useSearchParams();
  const conditions = parseConditions(query);
  const canonical = serializeConditions(conditions);
  const datasetKey = `${conditions.dataset.generatorVersion}/${conditions.dataset.seed}/${conditions.dataset.count}`;
  const [approvedDataset, setApprovedDataset] = useState<string | null>(null);
  const [shareStatus, setShareStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const requiresApproval = conditions.dataset.count === 1_000_000 && approvedDataset !== datasetKey;
  function apply(value: ExperimentConditions) {
    const encoded = serializeConditions(value);
    if (encoded !== canonical) window.history.pushState(null, "", `/experiments/main-thread?${encoded}`);
    setShareStatus("");
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/experiments/main-thread?${canonical}`);
      setShareStatus("현재 조건 링크를 복사했습니다.");
    } catch {
      setShareStatus("링크 복사를 사용할 수 없습니다. 아래 조건 링크를 길게 누르거나 우클릭해 복사해 주세요.");
    }
  }
  return <>
    <header><Link className="wordmark" href="/" aria-label="실험실 홈">F / P / L</Link><span className="edition">01 / MAIN THREAD</span></header>
    <section className="dashboard-intro">
      <p className="eyebrow">데이터 탐색 / 첫 번째 실험</p>
      <h1>같은 데이터에서,<br /><em>질문을 시작합니다.</em></h1>
      <p className="lead">이벤트 데이터를 탐색하고, 같은 입력에서 동기·Promise·Worker cold/warm의 실행 원본값을 확인해 보세요.</p>
    </section>
    <fieldset disabled={busy} className="dashboard-settings"><legend className="sr-only">데이터·탐색 조건</legend><Filters key={canonical} conditions={conditions} onApply={apply} /></fieldset>
    <div className="share-controls"><button type="button" onClick={copyLink}>현재 조건 링크 복사</button><a href={`?${canonical}`}>조건 공유 링크</a><p role="status">{shareStatus}</p></div>
    {requiresApproval ? <section className="empty-state" aria-label="대규모 데이터 확인"><h2>100만 건 데이터 준비</h2><p>데이터 생성·전달·탐색에 많은 메모리와 시간이 필요하며 기기에 따라 화면 반응이 늦어질 수 있습니다.</p><button type="button" className="primary-button" onClick={() => setApprovedDataset(datasetKey)}>100만 건 준비 시작</button></section> : <PreparedDataset key={datasetKey} conditions={conditions} onBusy={setBusy} />}
    <aside className="measurement-note"><h2>지금 보이는 것은 탐색 결과입니다.</h2><p>데이터 생성은 준비용 Worker에서 수행합니다. 이 화면의 필터·정렬과 표시 비용은 성능 측정값으로 기록하지 않습니다. 실행 비교는 별도의 핵심 구간만 관측하며, 위 탐색 비용과 섞지 않습니다.</p><p className="muted">생성기: {conditions.dataset.generatorVersion} · 고정 기준 시각: 2025-01-01 UTC · 동률은 이벤트 ID 오름차순</p></aside>
  </>;
}
