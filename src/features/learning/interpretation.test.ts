import { describe, expect, it } from "vitest";
import { getLesson } from "../../content/learning/catalog";
import { runFixture, sample } from "../../test-fixtures/run";
import type { RunRecord } from "../../lib/runs/types";
import { collected, missing } from "../../lib/measurement/timing";
import { readLessonRun, retryLessonHref } from "./interpretation";

function fixture(id = "microtasks"): RunRecord {
  const lesson = getLesson(id)!;
  const record = runFixture();
  return { ...record, learningContext: { lessonId: id, lessonVersion: lesson.version, prediction: 0 }, conditions: { ...record.conditions, targets: lesson.targets, repetitionsPerTarget: 1 }, samples: lesson.targets.map((target, i) => ({ ...sample(i + 1, i), ...target })) };
}
describe("learning interpretations", () => {
  it("reads raw valid samples, ignoring warmup, contamination and persisted summary", () => {
    const record = fixture();
    const altered = { ...record, samples: [...record.samples, { ...sample(900), phase: "warmup" as const }, { ...sample(800), contaminationReasons: ["visibility-change" as const] }], summary: [] };
    const reading = readLessonRun(altered, getLesson("microtasks")!);
    expect(reading.status).toBe("ready");
    expect(reading.observations[0]).toContain("1.00 ms (n=1)");
    expect(reading.observations[0]).toContain("2.00 ms (n=1)");
    expect(reading.observations.join()).not.toMatch(/900|800/);
    expect(reading.partial).toBe(false);
    expect(readLessonRun({ ...altered, conditions: { ...altered.conditions, repetitionsPerTarget: 2 } }, getLesson("microtasks")!).partial).toBe(true);
  });
  it.each(["failed", "cancelled"] as const)("does not derive observations from a %s run", (status) => {
    expect(readLessonRun({ ...fixture(), status }, getLesson("microtasks")!)).toMatchObject({ status: "incomplete", observations: [] });
  });
  it("rejects missing targets, mismatched lesson versions and contaminated-only runs", () => {
    const record = fixture(); const lesson = getLesson("microtasks")!;
    for (const changed of [
      { ...record, samples: [record.samples[0]] },
      { ...record, learningContext: { ...record.learningContext!, lessonVersion: "future" } },
      { ...record, conditions: { ...record.conditions, targets: [record.conditions.targets[0]] } },
      { ...record, samples: record.samples.map((s) => ({ ...s, contaminationReasons: ["visibility-change" as const] })) },
    ]) expect(readLessonRun(changed, lesson)).toMatchObject({ status: "unavailable", observations: [] });
  });
  it("keeps missing timing and unsupported Long Tasks distinct from zero", () => {
    const record = fixture("main-thread"); const lesson = getLesson("main-thread")!;
    const unsupported = readLessonRun({ ...record, samples: record.samples.map((s) => ({ ...s, timings: { ...s.timings, compute: missing("not measured") } })) }, lesson);
    expect(unsupported.observations[0]).toContain("미수집");
    expect(unsupported.observations[0]).not.toContain("0.00");
    expect(unsupported.observations[1]).not.toContain("0개");
    const supported = readLessonRun({ ...record, samples: record.samples.map((s, i) => ({ ...s, longTasks: collected({ count: i, totalDurationMs: i * 60, maxDurationMs: i * 60 }) })) }, lesson);
    expect(supported.observations[1]).toContain("2개 중 1개");
  });
  it("keeps Worker compute/completion boundaries and retry conditions separate", () => {
    const record = fixture("worker-transfer");
    const reading = readLessonRun(record, getLesson("worker-transfer")!);
    expect(reading.observations[0]).toContain("2.00 ms (n=1)");
    expect(reading.observations[0]).toContain("3.00 ms (n=1)");
    const href = new URL(retryLessonHref(record, 100_000)!, "https://example.test");
    expect(href.pathname).toBe("/learn/worker-transfer");
    expect(href.searchParams.get("count")).toBe("100000");
    expect(href.searchParams.get("seed")).toBe(String(record.conditions.dataset.seed));
    expect(href.searchParams.get("sort")).toBe(record.conditions.dashboard.sort.field);
    expect(retryLessonHref(runFixture(), 100_000)).toBeNull();
  });
});

describe("retry repetition settings", () => {
  it("restores UI-supported repetition counts without leaking manual environment", () => {
    const lesson = getLesson("main-thread")!;
    const base = runFixture();
    for (const repetitions of [5, 10, 1]) {
      const record = { ...base, learningContext: { lessonId: lesson.id, lessonVersion: lesson.version, prediction: null }, conditions: { ...base.conditions, repetitionsPerTarget: repetitions }, environment: { ...base.environment, deviceDescription: "PRIVATE-DEVICE", osDescription: "PRIVATE-OS" } };
      const href = retryLessonHref(record, 10_000)!;
      expect(new URL(href, "https://example.test").searchParams.get("repetitions")).toBe(String(repetitions === 10 ? 10 : 5));
      expect(href).not.toContain("PRIVATE");
    }
  });
});
