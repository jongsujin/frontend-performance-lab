import type { AnalyticsEvent } from "../../lib/dataset/types";
export interface StrategyResult {
  readonly events: readonly AnalyticsEvent[];
  readonly computeMs: number;
  readonly completionMs: number;
}
