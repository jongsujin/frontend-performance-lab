import type { RunRecord, RunSample } from "../lib/runs/types";
import { collected, missing } from "../lib/measurement/timing";
import { DEFAULT_TARGETS } from "../features/experiment-runner/machine";

export function sample(value: number | null, index = 0): RunSample {
  return {
    sampleId: `sample-${index}`, strategy: "sync", workerMode: null, iteration: index, sequence: index, phase: "measurement",
    timings: { unit: "ms", restore: collected(1), compute: value === null ? missing("no compute") : collected(value), completion: value === null ? missing("no completion") : collected(value + 1), validation: collected(1), render: missing("no render") },
    longTasks: { status: "unsupported", value: null, reason: "not supported" }, contaminationReasons: [], status: "completed", resultMatches: true, error: null,
  };
}
export function runFixture(): RunRecord {
  return {
    schemaVersion: 1, runId: "test-run", experimentId: "main-thread", experimentVersion: "1.0.0", buildCommit: collected("test-commit"),
    conditions: { dataset: { generatorVersion: "mulberry32-v1", seed: 42, count: 10_000 }, dashboard: { search: "", eventType: "all", sort: { field: "timestamp", direction: "desc" } }, targets: DEFAULT_TARGETS, warmupsPerTarget: 1, repetitionsPerTarget: 5, workerTimeoutMs: 30_000 },
    environment: { userAgent: "test-browser", language: "ko", hardwareConcurrency: collected(4), deviceDescription: "test-device", osDescription: "test-os", throttling: "none", devtools: "closed", cacheConditions: "warm", buildMode: "production", initialVisibility: "visible" },
    samples: [sample(1), sample(3, 1)], summary: [], status: "completed", warnings: [], createdAt: "2026-11-09T00:00:00.000Z",
  };
}
