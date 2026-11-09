import type { LongTaskMeasurements, Observation } from "../runs/types";
import { collected, missing, yieldTask } from "./timing";

export type TaskEntry = Pick<PerformanceEntry, "startTime" | "duration">;
/** Count full durations of tasks overlapping [start, end), not clipped pieces.
 * These are main-thread tasks, not Worker computation or TBT. Completion is
 * followed by task boundaries and takeRecords before observer disconnection.
 */
export function summarizeLongTasks(entries: readonly TaskEntry[], start: number, end: number): LongTaskMeasurements {
  const seen = new Set<string>();
  const durations: number[] = [];
  for (const entry of entries) {
    const key = `${entry.startTime}/${entry.duration}`;
    if (entry.startTime < end && entry.startTime + entry.duration > start && !seen.has(key)) {
      durations.push(entry.duration); seen.add(key);
    }
  }
  return { count: durations.length, totalDurationMs: durations.reduce((sum, value) => sum + value, 0), maxDurationMs: durations.length ? Math.max(...durations) : 0 };
}
export function observeLongTasks(Observer = globalThis.PerformanceObserver, settle: () => Promise<void> = yieldTask) {
  let observer: PerformanceObserver | undefined;
  let disposed = false;
  let unavailable: Observation<LongTaskMeasurements> | null = null;
  const entries: TaskEntry[] = [];
  try {
    if (!Observer?.supportedEntryTypes?.includes("longtask")) {
      unavailable = { status: "unsupported", value: null, reason: "Long Tasks API를 지원하지 않습니다." };
    } else {
      observer = new Observer((list) => entries.push(...list.getEntries()));
      observer.observe({ type: "longtask", buffered: false });
    }
  } catch {
    observer?.disconnect(); observer = undefined;
    unavailable = { status: "unsupported", value: null, reason: "Long Tasks 관측기를 시작하지 못했습니다." };
  }
  const dispose = () => { if (disposed) return; observer?.disconnect(); disposed = true; entries.length = 0; };
  return {
    dispose,
    async finish(start: number, end: number): Promise<Observation<LongTaskMeasurements>> {
      if (disposed) return missing("관측이 중단되었습니다.");
      if (unavailable) { dispose(); return unavailable; }
      // The core task must end before its Long Task entry can be queued.
      await settle();
      if (!disposed) entries.push(...(observer?.takeRecords() ?? []));
      await settle();
      if (disposed) return missing("관측이 중단되었습니다.");
      entries.push(...(observer?.takeRecords() ?? []));
      const result = collected(summarizeLongTasks(entries, start, end));
      dispose();
      return result;
    },
  };
}

export function trackVisibility(doc: Document = document) {
  let contaminated = doc.visibilityState !== "visible";
  const listener = () => { contaminated = true; };
  doc.addEventListener("visibilitychange", listener);
  return { reasons: () => contaminated ? ["visibility-change" as const] : [], dispose: () => doc.removeEventListener("visibilitychange", listener) };
}
