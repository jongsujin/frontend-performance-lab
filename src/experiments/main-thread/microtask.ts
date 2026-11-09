import type { AnalyticsEvent, SortSpec } from "../../lib/dataset/types";
import { sortEvents } from "../../lib/dataset/operations";
import { SampleTiming, checkAbort } from "../../lib/measurement/timing";
import type { StrategyResult } from "./types";

export function executeMicrotask(input: readonly AnalyticsEvent[], sort: SortSpec, timing: SampleTiming, signal: AbortSignal): Promise<StrategyResult> {
  const start = timing.now();
  return Promise.resolve().then(() => {
    checkAbort(signal);
    const result = timing.measure("compute", () => sortEvents(input, sort));
    return { events: result.value, computeMs: result.ms, completionMs: timing.record("completion", start, timing.now()) };
  });
}
