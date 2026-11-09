import { afterEach, describe, expect, it, vi } from "vitest";
import { SortWorkerClient, type SortWorker } from "./worker";
import { SampleTiming } from "../../lib/measurement/timing";
import type { SortRequest } from "../../workers/protocol";

const input = [{ id: "a", userId: "u", type: "click" as const, timestamp: 1, duration: 1 }];
const sort = { field: "timestamp" as const, direction: "asc" as const };
function fake() {
  const requests: SortRequest[] = [];
  const worker: SortWorker = { onmessage: null, onerror: null, onmessageerror: null, terminate: vi.fn(), postMessage: (value) => requests.push(value) };
  const receive = (data: unknown) => worker.onmessage?.({ data } as MessageEvent);
  return { worker, requests, receive };
}
afterEach(() => { vi.useRealTimers(); performance.clearMarks(); performance.clearMeasures(); });
describe("sort Worker lifecycle", () => {
  it("cold includes ready startup, correlates IDs and disposes on completion", async () => {
    const f = fake(); const client = new SortWorkerClient(() => f.worker);
    const timing = new SampleTiming("cold"); const signal = new AbortController().signal;
    const result = client.execute(input, sort, "run", signal, timing, "cold");
    expect(f.requests).toHaveLength(0);
    f.receive({ kind: "ready" }); await Promise.resolve(); await Promise.resolve();
    expect(f.requests).toHaveLength(1);
    const request = f.requests[0];
    f.receive({ ...request, requestId: "stale", ok: true, result: { events: input, computeMs: 2 } });
    f.receive({ ...request, runId: "old", ok: true, result: { events: input, computeMs: 2 } });
    expect(f.worker.terminate).not.toHaveBeenCalled();
    f.receive({ ...request, ok: true, result: { events: input, computeMs: 2 } });
    expect((await result).events).toEqual(input);
    expect(f.worker.terminate).toHaveBeenCalledTimes(1);
    timing.clear();
  });
  it("warm requires ready and reuses one Worker across requests", async () => {
    const f = fake(); const factory = vi.fn(() => f.worker); const client = new SortWorkerClient(factory);
    const signal = new AbortController().signal; const timing = new SampleTiming("warm");
    await expect(client.execute(input, sort, "run", signal, timing, "warm")).rejects.toThrow("준비");
    const ready = client.prepare(signal); f.receive({ kind: "ready" }); await ready;
    for (let i = 0; i < 2; i++) {
      const result = client.execute(input, sort, "run", signal, timing, "warm");
      const request = f.requests.at(-1)!;
      f.receive({ ...request, ok: true, result: { events: input, computeMs: 1 } });
      expect((await result).computeMs).toBe(1);
    }
    expect(factory).toHaveBeenCalledTimes(1);
    expect(f.worker.terminate).not.toHaveBeenCalled();
    client.dispose(); client.dispose();
    expect(f.worker.terminate).toHaveBeenCalledTimes(1);
  });
  it.each(["error", "messageerror", "failure", "malformed", "abort", "dispose", "timeout"])("rejects and cleans up on %s", async (scenario) => {
    vi.useFakeTimers();
    const f = fake(); const client = new SortWorkerClient(() => f.worker); const controller = new AbortController();
    const result = client.execute(input, sort, "run", controller.signal, new SampleTiming(scenario), "cold");
    const check = expect(result).rejects.toBeInstanceOf(Error);
    f.receive({ kind: "ready" }); await Promise.resolve(); await Promise.resolve();
    const late = f.worker.onmessage;
    if (scenario === "error") f.worker.onerror?.({} as ErrorEvent);
    if (scenario === "messageerror") f.worker.onmessageerror?.({} as MessageEvent);
    if (scenario === "failure") f.receive({ ...f.requests[0], ok: false, error: { message: "failed" } });
    if (scenario === "malformed") f.receive({ ...f.requests[0], ok: true, result: { events: input, computeMs: NaN } });
    if (scenario === "abort") controller.abort();
    if (scenario === "dispose") client.dispose();
    if (scenario === "timeout") vi.advanceTimersByTime(30_000);
    await check;
    late?.({ data: { ...f.requests[0], ok: true, result: { events: input, computeMs: 1 } } } as MessageEvent);
    expect(f.worker.terminate).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
  it("rejects duplicate work without cancelling the existing request", async () => {
    const f = fake(); const client = new SortWorkerClient(() => f.worker);
    const signal = new AbortController().signal; const timing = new SampleTiming("duplicate");
    const first = client.execute(input, sort, "run", signal, timing, "cold");
    await expect(client.execute(input, sort, "run", signal, timing, "cold")).rejects.toThrow("이미");
    f.receive({ kind: "ready" }); await Promise.resolve(); await Promise.resolve();
    f.receive({ ...f.requests[0], ok: true, result: { events: input, computeMs: 1 } });
    expect((await first).events).toEqual(input);
    expect(f.worker.terminate).toHaveBeenCalledTimes(1);
  });
  it("cleans up constructor and startup cancellation failures", async () => {
    const broken = new SortWorkerClient(() => { throw new Error("unsupported"); });
    await expect(broken.prepare(new AbortController().signal)).rejects.toThrow("unsupported");
    const f = fake(); const client = new SortWorkerClient(() => f.worker); const controller = new AbortController();
    const ready = client.prepare(controller.signal); const check = expect(ready).rejects.toMatchObject({ name: "AbortError" });
    controller.abort(); await check;
    expect(f.worker.terminate).toHaveBeenCalledTimes(1);
  });
  it("shares the 30-second cold deadline between startup and response", async () => {
    vi.useFakeTimers(); const f = fake(); const client = new SortWorkerClient(() => f.worker);
    const clock = { now: () => Date.now() } as Performance;
    const result = client.execute(input, sort, "run", new AbortController().signal, new SampleTiming("deadline", clock), "cold");
    const check = expect(result).rejects.toThrow("초과");
    vi.advanceTimersByTime(29_000);
    f.receive({ kind: "ready" }); await Promise.resolve(); await Promise.resolve();
    vi.advanceTimersByTime(1_000);
    await check;
    expect(f.worker.terminate).toHaveBeenCalledTimes(1);
  });
  it("times out while waiting for ready and releases startup resources", async () => {
    vi.useFakeTimers(); const f = fake(); const client = new SortWorkerClient(() => f.worker);
    const result = client.prepare(new AbortController().signal);
    const check = expect(result).rejects.toThrow("초과");
    vi.advanceTimersByTime(30_000); await check;
    expect(f.worker.terminate).toHaveBeenCalledTimes(1);
  });
});
