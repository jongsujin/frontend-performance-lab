import { describe, expect, it } from "vitest";
import { microtaskExample } from "./microtask-example";
import { quizSteps, expectedOutput } from "./microtask-quiz";

describe("Microtask example and teaching replay", () => {
  it("runs synchronous logs before the actual Promise reaction", async () => {
    const logs: string[] = [];
    microtaskExample((value) => logs.push(value));
    expect(logs).toEqual(["A", "C"]);
    await Promise.resolve();
    expect(logs).toEqual(expectedOutput);
  });

  it("never shows an output before its corresponding explanation step", () => {
    expect(quizSteps[0].outputCount).toBe(0);
    expect(quizSteps.at(-1)!.outputCount).toBe(expectedOutput.length);
    for (const [index, step] of quizSteps.entries()) {
      expect(step.outputCount).toBeLessThanOrEqual(expectedOutput.length);
      if (index) expect(step.outputCount).toBeGreaterThanOrEqual(quizSteps[index - 1].outputCount);
      if (step.queued.length) expect(expectedOutput.slice(0, step.outputCount)).not.toContain("B");
    }
    expect(quizSteps[2].queued).toEqual(["B 출력 콜백"]);
    expect(quizSteps.at(-1)!.queued).toEqual([]);
  });
});
