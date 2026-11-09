import type { AnalyticsEvent, SortSpec } from "../../lib/dataset/types";
import { sortEvents } from "../../lib/dataset/operations";
import { SampleTiming } from "../../lib/measurement/timing";
import type { StrategyResult } from "./types";

export function executeSync(input: readonly AnalyticsEvent[], sort: SortSpec, timing: SampleTiming): StrategyResult {
  const start = timing.now();
  const result = timing.measure("compute", () => sortEvents(input, sort));
  return { events: result.value, computeMs: result.ms, completionMs: timing.record("completion", start, timing.now()) };
}
