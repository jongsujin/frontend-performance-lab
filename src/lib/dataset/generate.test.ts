import { describe, expect, it } from "vitest";
import { BASE_TIME_MS, GENERATOR_VERSION, generateDataset } from "./generate";

const spec = { generatorVersion: "mulberry32-v1", seed: 42, count: 10_000 as const };
describe("deterministic dataset", () => {
  it("reproduces the same seed and distinguishes other seeds", () => {
    const a = generateDataset(spec);
    expect(generateDataset(spec)).toEqual(a);
    expect(generateDataset({ ...spec, seed: 43 })).not.toEqual(a);
    expect(a.slice(0, 2)).toMatchSnapshot();
  });
  it.each([10_000, 100_000, 1_000_000] as const)("generates %i unique bounded events", (count) => {
    const events = generateDataset({ ...spec, count });
    expect(events).toHaveLength(count);
    expect(new Set(events.map((event) => event.id)).size).toBe(count);
    expect(events.every((event) =>
      /^user-\d{5}$/.test(event.userId) && ["page_view", "click", "purchase"].includes(event.type) &&
      Number.isInteger(event.duration) && event.duration >= 0 && event.duration <= 60_000 &&
      event.timestamp <= BASE_TIME_MS && event.timestamp > BASE_TIME_MS - 30 * 86400_000,
    )).toBe(true);
  });
  it("accepts zero and maximum uint32 seeds, rejects invalid inputs and versions", () => {
    expect(generateDataset({ ...spec, seed: 0 })).toHaveLength(10_000);
    expect(generateDataset({ ...spec, seed: 0xffff_ffff })).toHaveLength(10_000);
    for (const seed of [-1, 1.5, NaN, Infinity, 0x1_0000_0000]) {
      expect(() => generateDataset({ ...spec, seed })).toThrow();
    }
    expect(() => generateDataset({ ...spec, generatorVersion: "future" })).toThrow();
    expect(GENERATOR_VERSION).toBe(spec.generatorVersion);
  });
});
