import type { ExecutionTarget, NumericSummary, Observation, RunSample, TargetSummary } from "../runs/types";
import { isValidSample } from "../../features/experiment-runner/machine";
import { collected, missing } from "./timing";

export function summarizeNumbers(values: readonly (number | null)[]): Observation<NumericSummary> {
  const sorted = values.filter((value): value is number => value !== null && Number.isFinite(value) && value >= 0).sort((a, b) => a - b);
  if (!sorted.length) return missing("유효하게 수집된 표본이 없습니다.");
  const middle = Math.floor(sorted.length / 2);
  return collected({ count: sorted.length, median: sorted.length % 2 ? sorted[middle] : sorted[middle - 1] / 2 + sorted[middle] / 2, min: sorted[0], max: sorted.at(-1)! });
}
export function summarizeSamples(samples: readonly RunSample[], targets: readonly ExecutionTarget[]): TargetSummary[] {
  return targets.map((target) => {
    const measured = samples.filter((sample) => sample.phase === "measurement" && sample.strategy === target.strategy && sample.workerMode === target.workerMode);
    const valid = measured.filter(isValidSample);
    const metric = (field: "compute" | "completion" | "render") => summarizeNumbers(valid.map((sample) => sample.timings[field].value));
    return { ...target, validSampleCount: valid.length, excludedSampleCount: measured.length - valid.length, computeMs: metric("compute"), completionMs: metric("completion"), renderMs: metric("render") };
  });
}
