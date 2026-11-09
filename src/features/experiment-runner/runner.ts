import { mainThreadExperiment } from "../../content/experiments/main-thread";
import type { AnalyticsEvent } from "../../lib/dataset/types";
import { sortEvents } from "../../lib/dataset/operations";
import type { LearningContext, RunConditions, RunEnvironment, RunRecord, RunSample, RunState, TimingMeasurements } from "../../lib/runs/types";
import { captureBuildCommit, captureEnvironment, type ManualEnvironment } from "../../lib/measurement/environment";
import { observeLongTasks, trackVisibility } from "../../lib/measurement/long-tasks";
import { checkAbort, collected, missing, SampleTiming, yieldTask } from "../../lib/measurement/timing";
import { executeSync } from "../../experiments/main-thread/sync";
import { executeMicrotask } from "../../experiments/main-thread/microtask";
import { SortWorkerClient, type SortWorkerFactory } from "../../experiments/main-thread/worker";
import { summarizeSamples } from "../../lib/measurement/statistics";
import { executionOrder, transition } from "./machine";

export function sameResult(actual: readonly AnalyticsEvent[], expected: readonly AnalyticsEvent[]): boolean {
  return actual.length === expected.length && actual.every((event, i) => {
    const reference = expected[i];
    return event && event.id === reference.id && event.userId === reference.userId && event.type === reference.type && event.timestamp === reference.timestamp && event.duration === reference.duration;
  });
}
export interface RunnerOptions {
  readonly events: readonly AnalyticsEvent[];
  readonly conditions: RunConditions;
  readonly manual?: ManualEnvironment;
  readonly warnings?: readonly string[];
  readonly learningContext?: LearningContext;
  readonly onState?: (state: RunState) => void;
  /** Low-frequency UI cue before restoration/yield; outside the core window. */
  readonly onSampleStart?: (target: RunConditions["targets"][number], phase: "warmup" | "measurement", iteration: number) => void;
  /** Optional future UI commit/paint boundary. No per-sample render is claimed without it. */
  readonly renderResult?: (events: readonly AnalyticsEvent[], signal: AbortSignal) => Promise<void>;
}
export interface RunnerDependencies {
  workerFactory: SortWorkerFactory;
  settle: () => Promise<void>;
  observe: typeof observeLongTasks;
  visibility: typeof trackVisibility;
  environment: (manual?: ManualEnvironment) => RunEnvironment;
  buildCommit: typeof captureBuildCommit;
}
const defaultDependencies: RunnerDependencies = {
  workerFactory: () => new Worker(new URL("../../workers/sort.worker.ts", import.meta.url), { type: "module" }),
  settle: yieldTask, observe: observeLongTasks, visibility: trackVisibility,
  environment: captureEnvironment, buildCommit: captureBuildCommit,
};
function blankTimings(): TimingMeasurements {
  return { unit: "ms", restore: missing("복원하지 않았습니다."), compute: missing("계산하지 않았습니다."), completion: missing("완료 시간을 수집하지 않았습니다."), validation: missing("검증하지 않았습니다."), render: missing("표본마다 화면을 갱신하지 않습니다.") };
}

export class ExperimentRunner {
  private active: AbortController | null = null;
  private state: RunState = "idle";
  private deps: RunnerDependencies;
  constructor(dependencies: Partial<RunnerDependencies> = {}) { this.deps = { ...defaultDependencies, ...dependencies }; }
  cancel() { this.active?.abort(); }
  get busy() { return this.active !== null; }

  async run(options: RunnerOptions): Promise<RunRecord> {
    if (this.active) throw new Error("이미 실행 중입니다.");
    const conditions = structuredClone(options.conditions);
    const learningContext = options.learningContext ? structuredClone(options.learningContext) : undefined;
    if (!conditions.targets.length || !Number.isInteger(conditions.warmupsPerTarget) || conditions.warmupsPerTarget < 1 ||
      !Number.isInteger(conditions.repetitionsPerTarget) || conditions.repetitionsPerTarget < 1 || conditions.repetitionsPerTarget > 100 ||
      !Number.isFinite(conditions.workerTimeoutMs) || conditions.workerTimeoutMs <= 0) throw new Error("올바르지 않은 반복 실행 조건입니다.");
    const keys = conditions.targets.map((target) => `${target.strategy}/${target.workerMode}`);
    if (new Set(keys).size !== keys.length) throw new Error("실행 전략이 중복되었습니다.");
    const controller = new AbortController();
    this.active = controller;
    const signal = controller.signal;
    const runId = crypto.randomUUID();
    const samples: RunSample[] = [];
    const cold = new SortWorkerClient(this.deps.workerFactory, conditions.workerTimeoutMs);
    const warm = new SortWorkerClient(this.deps.workerFactory, conditions.workerTimeoutMs);
    const createdAt = new Date().toISOString();
    let status: RunRecord["status"] = "completed";
    let environment: RunEnvironment | undefined;
    let buildCommit: RunRecord["buildCommit"] | undefined;
    const warnings: string[] = [...(options.warnings ?? [])];
    const setState = (next: RunState) => { this.state = transition(this.state, next); options.onState?.(next); };
    try {
      setState("preparing");
      environment = this.deps.environment(options.manual);
      buildCommit = this.deps.buildCommit();
      if (buildCommit.value?.endsWith("-dirty")) warnings.push("미커밋 변경이 포함된 빌드입니다. 공개 기준 결과로 사용하지 마세요.");
      if (environment.buildMode !== "production") warnings.push("production 빌드의 측정이 아닙니다.");
      // Freeze run inputs by copying event values once, outside every sample.
      const source = options.events.map((event) => ({ ...event }));
      const expected = sortEvents(source, conditions.dashboard.sort);
      await this.deps.settle();
      checkAbort(signal);
      let sequence = 0;
      for (const phase of ["warmup", "measurement"] as const) {
        const repetitions = phase === "warmup" ? conditions.warmupsPerTarget : conditions.repetitionsPerTarget;
        for (let iteration = 0; iteration < repetitions; iteration++) {
          for (const target of executionOrder(conditions.targets, iteration)) {
            checkAbort(signal);
            setState(phase === "warmup" ? "warming" : "running");
            options.onSampleStart?.(target, phase, iteration);
            const sampleId = crypto.randomUUID();
            const timing = new SampleTiming(`${runId}/${sampleId}`);
            const visibility = this.deps.visibility();
            let observer: ReturnType<typeof observeLongTasks> | undefined;
            let timings = blankTimings();
            let longTasks: RunSample["longTasks"] = missing("핵심 작업을 관측하지 않았습니다.");
            let outcome: Pick<RunSample, "status" | "resultMatches" | "error"> = { status: "completed", resultMatches: true, error: null };
            let failure: unknown;
            let failed = false;
            try {
              if (target.strategy === "worker" && target.workerMode === "warm") await warm.prepare(signal);
              const restored = timing.measure("restore", () => source.slice());
              timings = { ...timings, restore: collected(restored.ms) };
              // End preparation's task before starting the observation window.
              await this.deps.settle();
              checkAbort(signal);
              observer = this.deps.observe();
              const start = timing.now();
              const result = target.strategy === "sync" ? executeSync(restored.value, conditions.dashboard.sort, timing)
                : target.strategy === "microtask" ? await executeMicrotask(restored.value, conditions.dashboard.sort, timing, signal)
                : await (target.workerMode === "cold" ? cold : warm).execute(restored.value, conditions.dashboard.sort, runId, signal, timing, target.workerMode!);
              const end = timing.now();
              timings = { ...timings, compute: collected(result.computeMs), completion: collected(result.completionMs) };
              longTasks = await observer.finish(start, end);
              checkAbort(signal);
              setState("collecting");
              const validation = timing.measure("validation", () => sameResult(result.events, expected));
              timings = { ...timings, validation: collected(validation.ms) };
              if (!validation.value) {
                outcome = { status: "failed", resultMatches: false, error: "전략의 정렬 결과가 기준 결과와 다릅니다." };
                throw new Error(outcome.error!);
              }
              if (options.renderResult) {
                const renderStart = timing.now();
                await options.renderResult(result.events, signal);
                timings = { ...timings, render: collected(timing.record("render", renderStart, timing.now())) };
              }
              checkAbort(signal);
            } catch (error) {
              failure = error; failed = true;
              outcome = signal.aborted ? { status: "cancelled", resultMatches: null, error: null }
                : { status: "failed", resultMatches: outcome.resultMatches === false ? false : null, error: error instanceof Error ? error.message : String(error) };
            } finally {
              samples.push({ sampleId, ...target, iteration, sequence: sequence++, phase, timings, longTasks, contaminationReasons: visibility.reasons(), ...outcome } as RunSample);
              observer?.dispose(); visibility.dispose(); timing.clear();
            }
            if (failed) throw failure;
            await this.deps.settle();
          }
        }
      }
      checkAbort(signal);
      setState("completed");
    } catch (error) {
      status = signal.aborted ? "cancelled" : "failed";
      warnings.push(error instanceof Error ? error.message : String(error));
      setState(status);
    } finally {
      cold.dispose(); warm.dispose(); this.active = null;
    }
    if (!environment || !buildCommit) throw new Error("실행 환경을 수집하지 못했습니다.");
    return {
      schemaVersion: 1, runId, experimentId: mainThreadExperiment.experimentId, experimentVersion: mainThreadExperiment.experimentVersion,
      ...(learningContext ? { learningContext } : {}),
      buildCommit, conditions, environment, samples, summary: summarizeSamples(samples, conditions.targets), status, warnings, createdAt,
    };
  }
}
