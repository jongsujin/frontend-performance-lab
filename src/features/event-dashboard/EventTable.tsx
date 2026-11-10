import { eventTypeLabels } from "./ExperimentScenario";
import type { AnalyticsEvent } from "../../lib/dataset/types";

export function EventTable({ events }: { events: readonly AnalyticsEvent[] }) {
  return <div className="table-scroll" role="region" aria-label="이벤트 목록 (가로 스크롤 가능)" tabIndex={0}>
    <table>
      <caption>현재 페이지의 가상 활동 기록 · 발생 시각 UTC · 지속 시간 ms</caption>
      <thead><tr><th scope="col">이벤트 ID</th><th scope="col">사용자</th><th scope="col">유형</th><th scope="col">시각 (UTC)</th><th scope="col">지속 시간 (ms)</th></tr></thead>
      <tbody>{events.map((event) => <tr key={event.id}>
        <td>{event.id}</td><td>{event.userId}</td><td><span className="event-type" title={event.type}>{eventTypeLabels[event.type]}</span></td>
        <td><time dateTime={new Date(event.timestamp).toISOString()}>{new Date(event.timestamp).toISOString().replace("T", " ").replace("Z", "")}</time></td><td>{event.duration}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}
