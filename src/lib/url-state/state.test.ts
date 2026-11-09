import { describe, expect, it } from "vitest";
import { DEFAULT_CONDITIONS, parseConditions } from "./parse";
import { serializeConditions } from "./serialize";

describe("URL experiment conditions", () => {
  it("round trips Unicode, reserved characters, zero seed and all settings", () => {
    const value = { ...DEFAULT_CONDITIONS, dataset: { ...DEFAULT_CONDITIONS.dataset, count: 100_000 as const, seed: 0 }, strategy: "worker" as const,
      dashboard: { search: "사용자 & +?=", eventType: "purchase" as const, sort: { field: "duration" as const, direction: "asc" as const } } };
    expect(parseConditions(new URLSearchParams(serializeConditions(value)))).toEqual(value);
  });
  it("defaults missing, unknown and unsafe values", () => {
    expect(parseConditions(new URLSearchParams())).toEqual(DEFAULT_CONDITIONS);
    for (const bad of ["-1", "1.5", "Infinity", "NaN", "4294967296", "1e3", ""]) {
      expect(parseConditions(new URLSearchParams({ seed: bad })).dataset.seed).toBe(42);
    }
    expect(parseConditions(new URLSearchParams("count=999&strategy=eval&experiment=other&type=other&sort=other&direction=other&generator=future"))).toEqual(DEFAULT_CONDITIONS);
  });
  it("bounds text and omits events, results and unknown query keys", () => {
    expect(parseConditions(new URLSearchParams({ search: "x".repeat(300) })).dashboard.search).toHaveLength(200);
    const encoded = serializeConditions(parseConditions(new URLSearchParams("events=secret&results=secret&search=a%26b")));
    expect(encoded).not.toContain("secret");
    expect(encoded).toContain("search=a%26b");
  });
});
