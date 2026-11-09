import type { AnalyticsEvent, DashboardConditions, EventType, SortSpec } from "./types";

export function filterEvents(events: readonly AnalyticsEvent[], conditions: Pick<DashboardConditions, "search" | "eventType">): AnalyticsEvent[] {
  const search = conditions.search.trim().toLowerCase();
  return events.filter((event) =>
    (conditions.eventType === "all" || event.type === conditions.eventType) && event.userId.toLowerCase().includes(search),
  );
}

export function compareEvents(a: AnalyticsEvent, b: AnalyticsEvent, sort: SortSpec): number {
  const difference = a[sort.field] - b[sort.field];
  if (difference !== 0) return sort.direction === "asc" ? difference : -difference;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function sortEvents(events: readonly AnalyticsEvent[], sort: SortSpec): AnalyticsEvent[] {
  return [...events].sort((a, b) => compareEvents(a, b, sort));
}

export type EventSummary = Record<EventType, number> & { total: number };
export function summarizeEvents(events: readonly AnalyticsEvent[]): EventSummary {
  const summary: EventSummary = { total: events.length, page_view: 0, click: 0, purchase: 0 };
  for (const event of events) summary[event.type]++;
  return summary;
}
