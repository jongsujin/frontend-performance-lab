import type { AnalyticsEvent } from "../../lib/dataset/types";

export function EventTable({ events }: { events: readonly AnalyticsEvent[] }) {
  return <div className="table-scroll" role="region" aria-label="이벤트 목록 (가로 스크롤 가능)" tabIndex={0}>
    <table>
      <caption>현재 페이지의 이벤트 · 시각 UTC · Duration ms</caption>
      <thead><tr><th scope="col">이벤트 ID</th><th scope="col">사용자</th><th scope="col">유형</th><th scope="col">시각 (UTC)</th><th scope="col">Duration (ms)</th></tr></thead>
      <tbody>{events.map((event) => <tr key={event.id}>
        <td>{event.id}</td><td>{event.userId}</td><td><span className="event-type">{event.type}</span></td>
        <td><time dateTime={new Date(event.timestamp).toISOString()}>{new Date(event.timestamp).toISOString().replace("T", " ").replace("Z", "")}</time></td><td>{event.duration}</td>
      </tr>)}</tbody>
    </table>
  </div>;
}
