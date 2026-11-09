import { describe, expect, it, vi } from "vitest";
import { SampleTiming } from "./timing";
import { observeLongTasks, summarizeLongTasks, trackVisibility } from "./long-tasks";

describe("measurement ownership and boundaries", () => {
  it("records separate intervals and clears only owned marks and measures", () => {
    performance.mark("unrelated");
    const timing = new SampleTiming("run/sample");
    expect(timing.record("restore", 1, 3)).toBe(2);
    expect(timing.record("completion", 5, 9)).toBe(4);
    expect(performance.getEntriesByName("fpl/run/sample/completion")[0].duration).toBe(4);
    timing.clear();
    expect(performance.getEntriesByName("fpl/run/sample/completion")).toHaveLength(0);
    expect(performance.getEntriesByName("unrelated")).toHaveLength(1);
    performance.clearMarks("unrelated");
  });
  it("counts full overlapping tasks, excludes outside tasks and deduplicates delivery", () => {
    expect(summarizeLongTasks([
      { startTime: 0, duration: 50 }, { startTime: 50, duration: 60 }, { startTime: 50, duration: 60 },
      { startTime: 110, duration: 70 }, { startTime: 200, duration: 80 },
    ], 60, 110)).toEqual({ count: 1, totalDurationMs: 60, maxDurationMs: 60 });
  });
  it("distinguishes unsupported observation from supported zero", async () => {
    const unsupported = class { static supportedEntryTypes = []; } as unknown as typeof PerformanceObserver;
    expect(await observeLongTasks(unsupported).finish(0, 10)).toMatchObject({ status: "unsupported", value: null });
    const disconnect = vi.fn();
    const supported = class {
      static supportedEntryTypes = ["longtask"];
      observe = vi.fn(); takeRecords = () => []; disconnect = disconnect;
    } as unknown as typeof PerformanceObserver;
    expect(await observeLongTasks(supported, async () => {}).finish(0, 10)).toMatchObject({ status: "collected", value: { count: 0 } });
    expect(disconnect).toHaveBeenCalled();
  });
  it("drains delayed entries before disconnecting and discards after disposal", async () => {
    let callback: PerformanceObserverCallback;
    const disconnect = vi.fn();
    const Observer = class {
      static supportedEntryTypes = ["longtask"];
      constructor(receive: PerformanceObserverCallback) { callback = receive; }
      observe() {} takeRecords() { return [{ startTime: 5, duration: 60 }]; } disconnect = disconnect;
    } as unknown as typeof PerformanceObserver;
    const settle = vi.fn(async () => { callback!({ getEntries: () => [{ startTime: 100, duration: 100 }] } as PerformanceObserverEntryList, {} as PerformanceObserver); });
    const observer = observeLongTasks(Observer, settle);
    expect(await observer.finish(0, 80)).toMatchObject({ value: { count: 1, totalDurationMs: 60 } });
    expect(settle).toHaveBeenCalledTimes(2);
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(await observer.finish(0, 80)).toMatchObject({ status: "not-collected", value: null });
  });
  it("records every visibility change and removes its listener", () => {
    const doc = new EventTarget(); Object.assign(doc, { visibilityState: "visible" });
    const remove = vi.spyOn(doc, "removeEventListener");
    const tracker = trackVisibility(doc as Document);
    expect(tracker.reasons()).toEqual([]);
    doc.dispatchEvent(new Event("visibilitychange"));
    expect(tracker.reasons()).toEqual(["visibility-change"]);
    tracker.dispose(); expect(remove).toHaveBeenCalled();
  });
});
