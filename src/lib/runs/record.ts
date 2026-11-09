import type { ExecutionTarget, Observation, RunRecord, RunSample } from "./types";
import { summarizeSamples } from "../measurement/statistics";

/** Explicit projection: event arrays and accidental extra fields are never persisted/exported. */
function observation<T, U>(value: Observation<T>, project: (value: T) => U): Observation<U> {
  return value.status === "collected" ? { status: value.status, value: project(value.value), reason: null } : { status: value.status, value: null, reason: value.reason };
}
const scalar = <T>(value: T) => value;
export function projectRunRecord(record: RunRecord): RunRecord {
  const { conditions: c, environment: e } = record;
  const target = (value: ExecutionTarget): ExecutionTarget => value.strategy === "worker" ? { strategy: "worker", workerMode: value.workerMode } : { strategy: value.strategy, workerMode: null };
  const samples = record.samples.map((s): RunSample => ({
    sampleId: s.sampleId, ...target(s), iteration: s.iteration, sequence: s.sequence, phase: s.phase,
    timings: { unit: "ms", restore: observation(s.timings.restore, scalar), compute: observation(s.timings.compute, scalar), completion: observation(s.timings.completion, scalar), validation: observation(s.timings.validation, scalar), render: observation(s.timings.render, scalar) },
    longTasks: observation(s.longTasks, (v) => ({ count: v.count, totalDurationMs: v.totalDurationMs, maxDurationMs: v.maxDurationMs })),
    contaminationReasons: [...s.contaminationReasons],
    ...(s.status === "completed" ? { status: s.status, resultMatches: true, error: null } : s.status === "failed" ? { status: s.status, resultMatches: s.resultMatches, error: s.error } : { status: s.status, resultMatches: null, error: null }),
  }));
  return {
    schemaVersion: 1, runId: record.runId, experimentId: record.experimentId, experimentVersion: record.experimentVersion,
    ...(record.learningContext ? { learningContext: { lessonId: record.learningContext.lessonId, lessonVersion: record.learningContext.lessonVersion, prediction: record.learningContext.prediction } } : {}),
    buildCommit: observation(record.buildCommit, scalar),
    conditions: { dataset: { generatorVersion: c.dataset.generatorVersion, seed: c.dataset.seed, count: c.dataset.count }, dashboard: { search: c.dashboard.search, eventType: c.dashboard.eventType, sort: { field: c.dashboard.sort.field, direction: c.dashboard.sort.direction } }, targets: c.targets.map(target), warmupsPerTarget: c.warmupsPerTarget, repetitionsPerTarget: c.repetitionsPerTarget, workerTimeoutMs: c.workerTimeoutMs },
    environment: { userAgent: e.userAgent, language: e.language, hardwareConcurrency: observation(e.hardwareConcurrency, scalar), deviceDescription: e.deviceDescription, osDescription: e.osDescription, throttling: e.throttling, devtools: e.devtools, cacheConditions: e.cacheConditions, buildMode: e.buildMode, initialVisibility: e.initialVisibility },
    samples, summary: summarizeSamples(samples, c.targets), status: record.status, warnings: [...record.warnings], createdAt: record.createdAt,
  };
}
