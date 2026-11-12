import { describe, expect, it } from "vitest";
import { concepts } from "../knowledge/catalog";
import { lessons } from "./catalog";
import { practices } from "./practices";
import { getSubject, subjects, subjectActivities, subjectForConcept, topicRouteIds } from "./subjects";

describe("subject navigation integrity", () => {
  it("keeps every existing concept reachable under exactly one subject", () => {
    const ids = subjects.flatMap(subject => subject.conceptIds);
    expect([...ids].sort()).toEqual(concepts.map(concept => concept.id).sort());
    expect(new Set(ids).size).toBe(ids.length);
    for (const concept of concepts) expect(subjectForConcept(concept.id)).toBeDefined();
  });
  it("keeps every executable lesson and practice reachable without claiming unavailable content", () => {
    const activities = subjects.flatMap(subjectActivities);
    expect(activities.map(activity => activity.id).sort()).toEqual([...lessons, ...practices].map(activity => activity.id).sort());
    expect(getSubject("nextjs")?.conceptIds.length).toBeGreaterThan(0);
    expect(subjectActivities(getSubject("nextjs")!)).toEqual([]);
  });
  it("resolves legacy experiment topic URLs to their new parent subjects", () => {
    expect(getSubject("javascript-runtime")?.id).toBe("javascript");
    expect(getSubject("parallelism")?.id).toBe("javascript");
    expect(getSubject("rendering")?.id).toBe("browser");
    for (const id of topicRouteIds) expect(getSubject(id)).toBeDefined();
    expect(getSubject("missing")).toBeUndefined();
  });
});
