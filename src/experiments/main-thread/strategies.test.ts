import { describe, expect, it } from "vitest";
import { executeSync } from "./sync";
import { executeMicrotask } from "./microtask";
import { generateDataset, GENERATOR_VERSION } from "../../lib/dataset/generate";
import { SampleTiming } from "../../lib/measurement/timing";

const sort = { field: "duration" as const, direction: "desc" as const };
describe("main-thread strategies", () => {
  it("sorts the same immutable input with the same result, including ties", async () => {
    const input = generateDataset({ generatorVersion: GENERATOR_VERSION, seed: 42, count: 10_000 });
    const original = structuredClone(input);
    const timing = new SampleTiming("equivalence");
    try {
      const sync = executeSync(input, sort, timing);
      const microtask = await executeMicrotask(input, sort, timing, new AbortController().signal);
      expect(microtask.events).toEqual(sync.events);
      expect(input).toEqual(original);
      expect(sync.computeMs).toBeGreaterThanOrEqual(0);
    } finally { timing.clear(); }
  });
  it("runs computation in the Promise reaction, and respects cancellation before it", async () => {
    const timing = new SampleTiming("microtask");
    const input = [{ id: "b", userId: "u", type: "click" as const, timestamp: 1, duration: 1 }, { id: "a", userId: "u", type: "click" as const, timestamp: 1, duration: 1 }];
    const controller = new AbortController();
    const result = executeMicrotask(input, sort, timing, controller.signal);
    controller.abort();
    await expect(result).rejects.toMatchObject({ name: "AbortError" });
    expect(executeSync([], sort, timing).events).toEqual([]);
    timing.clear();
  });
});
