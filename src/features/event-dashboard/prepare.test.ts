import { afterEach, describe, expect, it, vi } from "vitest";
import { generateDataset, GENERATOR_VERSION } from "../../lib/dataset/generate";
import { startPreparation, type DatasetState, type PreparationWorker } from "./prepare";

const spec = { generatorVersion: GENERATOR_VERSION, seed: 42, count: 10_000 as const };
const identity = { requestId: "request-1", runId: "run-1" };
function fakeWorker(): PreparationWorker {
  return { onmessage: null, onerror: null, onmessageerror: null, postMessage: vi.fn(), terminate: vi.fn() };
}
function setup() {
  const worker = fakeWorker();
  const states: DatasetState[] = [];
  const dispose = startPreparation(spec, () => worker, identity, (state) => states.push(state));
  const respond = (data: unknown) => worker.onmessage?.({ data } as MessageEvent);
  return { worker, states, dispose, respond };
}
afterEach(() => vi.useRealTimers());
describe("preparation lifecycle", () => {
  it("correlates requests, ignores stale identities and releases a completed Worker", () => {
    const { worker, states, respond } = setup();
    expect(worker.postMessage).toHaveBeenCalledWith({ kind: "prepare", ...identity, dataset: spec });
    respond({ kind: "prepare", requestId: "old", runId: identity.runId, ok: false });
    respond({ kind: "prepare", requestId: identity.requestId, runId: "old", ok: false });
    expect(states).toHaveLength(1);
    respond({ kind: "prepare", ...identity, ok: true, result: { dataset: spec, events: generateDataset(spec) } });
    expect(states.at(-1)?.status).toBe("ready");
    expect(worker.terminate).toHaveBeenCalledTimes(1);
    expect(worker.onmessage).toBeNull();
  });
  it("disposes idempotently and ignores callbacks retained after unmount or input change", () => {
    const { worker, states, dispose } = setup();
    const lateCallback = worker.onmessage;
    dispose(); dispose();
    lateCallback?.({ data: { kind: "prepare", ...identity, ok: false, error: { message: "late" } } } as MessageEvent);
    expect(states.map((state) => state.status)).toEqual(["loading"]);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });
  it.each(["error", "messageerror", "failure", "malformed", "wrong-spec"])("cleans up on %s and can retry", (scenario) => {
    const first = setup();
    if (scenario === "error") first.worker.onerror?.(new Event("error"));
    else if (scenario === "messageerror") first.worker.onmessageerror?.({} as MessageEvent);
    else first.respond({ kind: "prepare", ...identity, ok: scenario !== "failure", error: { message: "failed" }, result: scenario === "wrong-spec" ? { dataset: { ...spec, seed: 99 }, events: generateDataset(spec) } : null });
    expect(first.states.at(-1)?.status).toBe("failed");
    expect(first.worker.terminate).toHaveBeenCalledTimes(1);
    const retry = setup();
    retry.respond({ kind: "prepare", ...identity, ok: true, result: { dataset: spec, events: generateDataset(spec) } });
    expect(retry.states.at(-1)?.status).toBe("ready");
  });
  it("handles constructor failure without leaving a pending request", () => {
    const onState = vi.fn();
    const dispose = startPreparation(spec, () => { throw Error("unsupported"); }, identity, onState);
    expect(onState.mock.calls.at(-1)?.[0].status).toBe("failed");
    dispose();
  });
  it("cleans up when sending fails before a response", () => {
    const worker = fakeWorker();
    worker.postMessage = () => { throw Error("clone failed"); };
    const onState = vi.fn();
    startPreparation(spec, () => worker, identity, onState);
    expect(onState.mock.calls.at(-1)?.[0].status).toBe("failed");
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });
  it("times out and cancels the timeout on disposal", () => {
    vi.useFakeTimers();
    const first = setup();
    vi.advanceTimersByTime(30_000);
    expect(first.states.at(-1)?.status).toBe("failed");
    expect(first.worker.terminate).toHaveBeenCalledTimes(1);
    const next = setup(); next.dispose();
    vi.advanceTimersByTime(30_000);
    expect(next.states).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});
