import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultDelays, mockSeats, RequestRace, strategies } from "./model";

describe("ticketing response race", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  it("reproduces stale overwrite while guards and cancellation retain the latest intent", async () => {
    const race = new RequestRace();
    race.select("saturday", defaultDelays);
    race.select("sunday", defaultDelays);
    await vi.advanceTimersByTimeAsync(300);
    for (const strategy of strategies) expect(race.getSnapshot().panels[strategy].result?.date).toBe("sunday");
    await vi.advanceTimersByTimeAsync(1200);
    const { panels, selected } = race.getSnapshot();
    expect(selected).toBe("sunday");
    expect(panels.naive.result).toEqual({ date: "saturday", seats: 12, requestId: 1 });
    expect(panels.latest.result).toEqual({ date: "sunday", seats: 34, requestId: 2 });
    expect(panels.cancel.result).toEqual(panels.latest.result);
    expect(panels.latest.requests[0].status).toBe("ignored");
    expect(panels.cancel.requests[0].status).toBe("cancelled");
    race.dispose();
  });
  it("uses request identity even when the same date is selected twice", async () => {
    const race = new RequestRace();
    race.select("saturday", defaultDelays);
    race.select("saturday", { saturday: 100, sunday: 100 });
    await vi.runAllTimersAsync();
    expect(race.getSnapshot().panels.naive.result?.requestId).toBe(1);
    expect(race.getSnapshot().panels.latest.result?.requestId).toBe(2);
    expect(race.getSnapshot().panels.cancel.result?.requestId).toBe(2);
    race.dispose();
  });
  it("agrees for ordered responses and snapshots configured delay per request", async () => {
    const race = new RequestRace();
    const delays = { saturday: 100, sunday: 300 };
    race.select("saturday", delays);
    delays.saturday = 900;
    await vi.advanceTimersByTimeAsync(100);
    expect(race.getSnapshot().panels.naive.requests[0].delay).toBe(100);
    race.select("sunday", delays);
    await vi.runAllTimersAsync();
    for (const strategy of strategies) expect(race.getSnapshot().panels[strategy].result?.date).toBe("sunday");
    race.dispose();
  });
  it("reset clears timers and prevents already-resolved old results from entering a new session", async () => {
    const race = new RequestRace();
    race.select("saturday", { saturday: 0, sunday: 300 });
    vi.advanceTimersByTime(0); // resolved promises have not applied their callbacks yet
    race.reset();
    race.select("sunday", defaultDelays);
    await vi.advanceTimersByTimeAsync(300);
    for (const strategy of strategies) {
      expect(race.getSnapshot().panels[strategy].requests).toHaveLength(1);
      expect(race.getSnapshot().panels[strategy].result?.date).toBe("sunday");
    }
    race.reset();
    expect(vi.getTimerCount()).toBe(0);
    expect(race.getSnapshot().selected).toBeNull();
    race.dispose();
  });
  it("dispose aborts work, releases subscribers and ignores further selection", async () => {
    const race = new RequestRace();
    const listener = vi.fn();
    const unsubscribe = race.subscribe(listener);
    race.select("saturday", defaultDelays);
    unsubscribe();
    race.dispose();
    listener.mockClear();
    race.select("sunday", defaultDelays);
    await vi.runAllTimersAsync();
    expect(vi.getTimerCount()).toBe(0);
    expect(listener).not.toHaveBeenCalled();
    expect(race.getSnapshot().selected).toBeNull();
  });
  it("rejects pre-aborted and pending mock requests without leaving timers", async () => {
    const controller = new AbortController();
    const request = mockSeats("saturday", 1, 100, controller.signal);
    controller.abort();
    await expect(request).rejects.toMatchObject({ name: "AbortError" });
    await expect(mockSeats("sunday", 2, 100, controller.signal)).rejects.toMatchObject({ name: "AbortError" });
    expect(vi.getTimerCount()).toBe(0);
  });
});
