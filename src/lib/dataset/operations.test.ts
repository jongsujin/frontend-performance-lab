import { describe, expect, it } from "vitest";
import type { AnalyticsEvent } from "./types";
import { filterEvents, sortEvents, summarizeEvents } from "./operations";

const events: readonly AnalyticsEvent[] = Object.freeze([
  Object.freeze({ id: "b", userId: "user-00001", type: "click", timestamp: 20, duration: 4 }),
  Object.freeze({ id: "a", userId: "user-00002", type: "purchase", timestamp: 20, duration: 8 }),
  Object.freeze({ id: "c", userId: "user-00001", type: "page_view", timestamp: 10, duration: 4 }),
]);
describe("common event operations", () => {
  it("filters normalized user search and type together and summarizes all matches", () => {
    expect(filterEvents(events, { search: " USER-00001 ", eventType: "all" })).toHaveLength(2);
    const filtered = filterEvents(events, { search: "00001", eventType: "click" });
    expect(filtered.map((event) => event.id)).toEqual(["b"]);
    expect(summarizeEvents(filtered)).toEqual({ total: 1, page_view: 0, click: 1, purchase: 0 });
    expect(filterEvents(events, { search: "missing", eventType: "all" })).toEqual([]);
  });
  it("sorts numeric fields with ascending ID ties in either direction without mutation", () => {
    expect(sortEvents(events, { field: "timestamp", direction: "desc" }).map((e) => e.id)).toEqual(["a", "b", "c"]);
    expect(sortEvents(events, { field: "duration", direction: "asc" }).map((e) => e.id)).toEqual(["b", "c", "a"]);
    expect(sortEvents(events, { field: "duration", direction: "desc" }).map((e) => e.id)).toEqual(["a", "b", "c"]);
    expect(events.map((e) => e.id)).toEqual(["b", "a", "c"]);
  });
  it("supports empty inputs", () => {
    expect(filterEvents([], { search: "", eventType: "all" })).toEqual([]);
    expect(sortEvents([], { field: "duration", direction: "asc" })).toEqual([]);
    expect(summarizeEvents([])).toEqual({ total: 0, page_view: 0, click: 0, purchase: 0 });
  });
});
