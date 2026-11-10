import { eventTypeLabels } from "./ExperimentScenario";
import type { EventSummary } from "../../lib/dataset/operations";

export function Summary({ summary, totalCount }: { summary: EventSummary; totalCount: number }) {
  return <section className="dataset-summary" aria-label="필터 결과 집계">
    <div><span>전체 데이터</span><strong>{totalCount.toLocaleString("ko-KR")}건</strong></div>
    <div><span>필터 결과</span><strong data-testid="filtered-count">{summary.total.toLocaleString("ko-KR")}건</strong></div>
    {(["page_view", "click", "purchase"] as const).map((type) => <div key={type}><span>{eventTypeLabels[type]}</span><strong data-testid={`count-${type}`}>{summary[type].toLocaleString("ko-KR")}건</strong></div>)}
  </section>;
}
