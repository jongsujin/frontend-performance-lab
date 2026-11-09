/** Timestamps are epoch milliseconds; durations are milliseconds. */
export type EventType = "page_view" | "click" | "purchase";
export interface AnalyticsEvent {
  readonly id: string;
  readonly userId: string;
  readonly type: EventType;
  readonly timestamp: number;
  readonly duration: number;
}

export type DatasetCount = 10_000 | 100_000 | 1_000_000;
export interface DatasetSpec {
  readonly generatorVersion: string;
  readonly seed: number;
  readonly count: DatasetCount;
}

/** Numeric primary comparison; ties use id in ascending UTF-16 code-unit order.
 * Operations preserve the original input array. No locale-dependent comparison.
 */
export interface SortSpec {
  readonly field: "timestamp" | "duration";
  readonly direction: "asc" | "desc";
}
export interface DashboardConditions {
  readonly search: string;
  readonly eventType: EventType | "all";
  readonly sort: SortSpec;
}
