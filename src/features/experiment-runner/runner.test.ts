import { describe, expect, it, vi } from "vitest";
import { ExperimentRunner, type RunnerDependencies } from "./runner";
import { DEFAULT_TARGETS, executionOrder, isValidSample, transition } from "./machine";
import { generateDataset, GENERATOR_VERSION } from "../../lib/dataset/generate";
import { sortEvents } from "../../lib/dataset/operations";
import { collected } from "../../lib/measurement/timing";
import type { RunConditions, RunEnvironment } from "../../lib/runs/types";
import type { SortWorker } from "../../experiments/main-thread/worker";

const conditions: RunConditions = { dataset: { generatorVersion: GENERATOR_VERSION, seed: 42, count: 10_000 }, dashboard: { search: "", eventType: "all", sort: { field: "duration", direction: "asc" } }, targets: DEFAULT_TARGETS, warmupsPerTarget: 1, repetitionsPerTarget: 5, workerTimeoutMs: 30_000 };
const events = generateDataset(conditions.dataset);
const environment: RunEnvironment = { userAgent: "test", language: "ko", hardwareConcurrency: collected(4), deviceDescription: null, osDescription: null, throttling: null, devtools: "unknown", cacheConditions: null, buildMode: "production", initialVisibility: "visible" };
function setup(mode: "normal" | "wrong" | "cancel" | "dirty" = "normal") {
  const workers: SortWorker[] = []; const disposeObserver = vi.fn(); const disposeVisibility = vi.fn();
  const deps: Partial<RunnerDependencies> = {
    environment: () => environment, buildCommit: () => collected("test-commit"), settle: async () => {},
    visibility: () => ({ reasons: () => mode === "dirty" ? ["visibility-change"] : [], dispose: disposeVisibility }),
    observe: () => ({ finish: async () => collected({ count: 0, totalDurationMs: 0, maxDurationMs: 0 }), dispose: disposeObserver }),
    workerFactory: () => {
      const worker: SortWorker = {
        onmessage: null, onerror: null, onmessageerror: null, terminate: vi.fn(),
        postMessage(request) {
          if (mode === "cancel") runner.cancel();
          queueMicrotask(() => worker.onmessage?.({ data: { ...request, ok: true, result: { events: mode === "wrong" ? [] : sortEvents(request.events, request.sort), computeMs: 1 } } } as MessageEvent));
        },
      };
      workers.push(worker);
      queueMicrotask(() => worker.onmessage?.({ data: { kind: "ready" } } as MessageEvent));
      return worker;
    },
  };
  const runner = new ExperimentRunner(deps);
  return { runner, workers, disposeObserver, disposeVisibility };
}
describe("repeated experiment runner", () => {
  it("uses one warmup and five measurements per target in rotated order", async () => {
    const { runner, workers, disposeObserver, disposeVisibility } = setup(); const states: string[] = [];
    const starts: string[] = [];
    const record = await runner.run({ events, conditions, onState: (state) => states.push(state), onSampleStart: (target, phase, iteration) => starts.push(`${target.strategy}/${target.workerMode}/${phase}/${iteration}`) });
    expect(record.status, JSON.stringify(record.warnings)).toBe("completed");
    expect(record.samples).toHaveLength(24);
    expect(starts).toEqual(record.samples.map((sample) => `${sample.strategy}/${sample.workerMode}/${sample.phase}/${sample.iteration}`));
    expect(record.samples.filter(isValidSample)).toHaveLength(20);
    for (const target of DEFAULT_TARGETS) expect(record.samples.filter((sample) => sample.strategy === target.strategy && sample.workerMode === target.workerMode && isValidSample(sample))).toHaveLength(5);
    expect(record.samples.slice(8, 12).map((sample) => [sample.strategy, sample.workerMode])).toEqual(executionOrder(DEFAULT_TARGETS, 1).map((target) => [target.strategy, target.workerMode]));
    expect(record.samples.map((sample) => sample.sequence)).toEqual(Array.from({ length: 24 }, (_, i) => i));
    expect(record.samples.every((sample) => sample.timings.render.value === null)).toBe(true);
    expect(workers).toHaveLength(7); // six cold Workers and one warm Worker
    expect(workers.every((worker) => vi.mocked(worker.terminate).mock.calls.length === 1)).toBe(true);
    expect(disposeObserver).toHaveBeenCalledTimes(24); expect(disposeVisibility).toHaveBeenCalledTimes(24);
    expect(states[0]).toBe("preparing"); expect(states.at(-1)).toBe("completed");
    expect(performance.getEntriesByType("measure").filter((entry) => entry.name.startsWith(`fpl/${record.runId}`))).toHaveLength(0);
    expect(runner.busy).toBe(false);
  });
  it("supports ten report repetitions and excludes contaminated samples", async () => {
    const { runner } = setup("dirty");
    const record = await runner.run({ events, conditions: { ...conditions, targets: [DEFAULT_TARGETS[0]], repetitionsPerTarget: 10 } });
    expect(record.samples).toHaveLength(11);
    expect(record.samples.filter(isValidSample)).toHaveLength(0);
    expect(record.samples.every((sample) => sample.contaminationReasons.includes("visibility-change"))).toBe(true);
  });
  it("rejects duplicate runs, snapshots options, cancels and permits a new run", async () => {
    const { runner } = setup(); const editable = structuredClone(conditions);
    const learningContext = { lessonId: "microtasks", lessonVersion: "1.0.0", prediction: 0 };
    const first = runner.run({ events, conditions: editable, learningContext });
    await expect(runner.run({ events, conditions })).rejects.toThrow("이미");
    Object.assign(editable, { repetitionsPerTarget: 99 });
    learningContext.prediction = 1;
    runner.cancel();
    const cancelled = await first;
    expect(cancelled.status).toBe("cancelled"); expect(cancelled.conditions.repetitionsPerTarget).toBe(5);
    expect(cancelled.learningContext?.prediction).toBe(0);
    const next = await runner.run({ events, conditions: { ...conditions, targets: [DEFAULT_TARGETS[0]], repetitionsPerTarget: 1 } });
    expect(next.status).toBe("completed");
  });
  it.each(["wrong", "cancel"] as const)("excludes %s Worker samples and clears resources", async (mode) => {
    const { runner, workers } = setup(mode);
    const record = await runner.run({ events, conditions });
    expect(record.status, JSON.stringify(record.warnings)).toBe(mode === "wrong" ? "failed" : "cancelled");
    expect(record.samples.at(-1)?.status).toBe(record.status);
    expect(record.samples.filter(isValidSample)).toHaveLength(0);
    expect(workers.every((worker) => vi.mocked(worker.terminate).mock.calls.length === 1)).toBe(true);
  });
  it("separates optional rendering and excludes failed/cancelled samples", async () => {
    const { runner } = setup(); const render = vi.fn(async () => {});
    const record = await runner.run({ events, conditions: { ...conditions, targets: [DEFAULT_TARGETS[0]], repetitionsPerTarget: 1 }, renderResult: render });
    expect(render).toHaveBeenCalledTimes(2);
    const sample = record.samples[1];
    expect(sample.timings.render.status).toBe("collected");
    expect(isValidSample(sample)).toBe(true);
    expect(isValidSample({ ...sample, status: "failed", resultMatches: false, error: "failed" })).toBe(false);
    expect(isValidSample({ ...sample, status: "cancelled", resultMatches: null, error: null })).toBe(false);
  });
  it("rejects illegal transitions and empty or duplicate targets", async () => {
    expect(() => transition("idle", "completed")).toThrow();
    const { runner } = setup();
    await expect(runner.run({ events, conditions: { ...conditions, targets: [] } })).rejects.toThrow();
    await expect(runner.run({ events, conditions: { ...conditions, targets: [DEFAULT_TARGETS[0], DEFAULT_TARGETS[0]] } })).rejects.toThrow();
  });
});
