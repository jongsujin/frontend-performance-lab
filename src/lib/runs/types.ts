import type { DashboardConditions, DatasetSpec } from "../dataset/types";

export const RUN_SCHEMA_VERSION = 1 as const;
export type Strategy = "sync" | "microtask" | "worker";
/** Only Worker samples can have cold/warm modes. */
export type ExecutionTarget =
  | { readonly strategy: "sync" | "microtask"; readonly workerMode: null }
  | { readonly strategy: "worker"; readonly workerMode: "cold" | "warm" };
export type RunState = "idle" | "preparing" | "warming" | "running" | "collecting" | "completed" | "failed" | "cancelled";

/** Supported zero is distinct from an unsupported or uncollected value. */
export type Observation<T> =
  | { readonly status: "collected"; readonly value: T; readonly reason: null }
  | { readonly status: "unsupported" | "not-collected"; readonly value: null; readonly reason: string };
export type Milliseconds = Observation<number>;

export interface TimingMeasurements {
  readonly unit: "ms";
  /** Input restoration and result validation are outside the core operation. */
  readonly restore: Milliseconds;
  readonly compute: Milliseconds;
  /** Main-thread call start→return, cold create→receive, or warm post→receive. */
  readonly completion: Milliseconds;
  readonly validation: Milliseconds;
  readonly render: Milliseconds;
}
export interface LongTaskMeasurements {
  readonly count: number;
  readonly totalDurationMs: number;
  readonly maxDurationMs: number;
}
export type ContaminationReason = "visibility-change" | "conditions-changed";
export interface SampleData {
  readonly sampleId: string;
  readonly iteration: number;
  /** Monotonic position in the actual execution sequence, including warmups. */
  readonly sequence: number;
  readonly phase: "warmup" | "measurement";
  readonly timings: TimingMeasurements;
  /** Main-thread observations only; never Worker compute duration or TBT. */
  readonly longTasks: Observation<LongTaskMeasurements>;
  readonly contaminationReasons: readonly ContaminationReason[];
}
export type SampleOutcome =
  | { readonly status: "completed"; readonly resultMatches: true; readonly error: null }
  | { readonly status: "failed"; readonly resultMatches: false | null; readonly error: string }
  | { readonly status: "cancelled"; readonly resultMatches: null; readonly error: null };
export type RunSample = SampleData & ExecutionTarget & SampleOutcome;

export interface RunConditions {
  readonly dataset: DatasetSpec;
  readonly dashboard: DashboardConditions;
  readonly targets: readonly ExecutionTarget[];
  readonly warmupsPerTarget: number;
  readonly repetitionsPerTarget: number;
  readonly workerTimeoutMs: number;
}
export interface RunEnvironment {
  readonly userAgent: string;
  readonly language: string;
  readonly hardwareConcurrency: Observation<number>;
  readonly deviceDescription: string | null;
  readonly osDescription: string | null;
  readonly throttling: string | null;
  readonly devtools: "open" | "closed" | "unknown";
  readonly cacheConditions: string | null;
  readonly buildMode: "production" | "development" | "profiling";
  readonly initialVisibility: "visible" | "hidden";
}
export interface NumericSummary {
  readonly count: number;
  readonly median: number;
  readonly min: number;
  readonly max: number;
}
export type TargetSummary = ExecutionTarget & {
  readonly validSampleCount: number;
  readonly excludedSampleCount: number;
  readonly computeMs: Observation<NumericSummary>;
  readonly completionMs: Observation<NumericSummary>;
  readonly renderMs: Observation<NumericSummary>;
};
export interface LearningContext {
  readonly lessonId: string;
  readonly lessonVersion: string;
  /** Index into the versioned lesson's predictions; null means skipped. */
  readonly prediction: number | null;
}
/** Persist this metadata only, never the source event array. Future schema
 * versions must be preserved as unknown data and excluded from aggregation.
 */
export interface RunRecord {
  readonly schemaVersion: typeof RUN_SCHEMA_VERSION;
  readonly runId: string;
  readonly experimentId: "main-thread";
  readonly experimentVersion: string;
  /** Optional, backward-compatible learning metadata; never a measurement. */
  readonly learningContext?: LearningContext;
  readonly buildCommit: Observation<string>;
  readonly conditions: RunConditions;
  readonly environment: RunEnvironment;
  readonly samples: readonly RunSample[];
  readonly summary: readonly TargetSummary[];
  readonly status: "completed" | "failed" | "cancelled";
  readonly warnings: readonly string[];
  /** ISO 8601 UTC timestamp. */
  readonly createdAt: string;
}
