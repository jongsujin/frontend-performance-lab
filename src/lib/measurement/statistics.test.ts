import { describe, expect, it } from "vitest";
import { sample } from "../../test-fixtures/run";
import { summarizeNumbers, summarizeSamples } from "./statistics";

describe("statistics from raw valid samples", () => {
  it("handles empty, odd/even, zero and invalid measurements without mutating", () => {
    expect(summarizeNumbers([])).toMatchObject({ status: "not-collected", value: null });
    const values = [4, 0, 2, 6, null, NaN, -1, Infinity];
    expect(summarizeNumbers(values)).toMatchObject({ value: { count: 4, median: 3, min: 0, max: 6 } });
    expect(values[0]).toBe(4);
    expect(summarizeNumbers([5, 1, 3])).toMatchObject({ value: { count: 3, median: 3 } });
  });
  it("excludes warmup, failed, cancelled and contaminated samples and separates cold/warm", () => {
    const valid = sample(4);
    const results = summarizeSamples([
      valid, sample(null, 1), { ...valid, phase: "warmup" },
      { ...valid, status: "failed", resultMatches: false, error: "error" },
      { ...valid, status: "cancelled", resultMatches: null, error: null },
      { ...valid, contaminationReasons: ["visibility-change"] },
      { ...valid, strategy: "worker", workerMode: "cold" },
      { ...sample(8), strategy: "worker", workerMode: "warm" },
    ], [{ strategy: "sync", workerMode: null }, { strategy: "worker", workerMode: "cold" }, { strategy: "worker", workerMode: "warm" }]);
    expect(results[0]).toMatchObject({ validSampleCount: 2, excludedSampleCount: 3, computeMs: { value: { count: 1, median: 4 } }, renderMs: { value: null } });
    expect(results[1].computeMs.value?.median).toBe(4);
    expect(results[2].computeMs.value?.median).toBe(8);
  });
});
