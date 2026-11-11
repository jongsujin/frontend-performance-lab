import { describe, expect, it } from "vitest";
import { concepts, getScenario } from "../knowledge/catalog";
import { subjects, subjectActivities } from "./subjects";
import { curriculumPosition, getCurriculum } from "./curriculum";

describe("progressive reading paths", () => {
  it("covers the catalog once and keeps prerequisites, ordered stages and destinations valid", () => {
    const known = new Set(concepts.map(note => note.id));
    const ids: string[] = [];
    for (const subject of subjects) {
      const course = getCurriculum(subject.id)!;
      expect(course.stages.map(stage => stage.id)).toEqual(["start", "basics", "principles", "application"]);
      expect(course.prerequisite.length).toBeGreaterThan(10);
      expect(course.stages[0].conceptIds.length).toBeGreaterThan(0);
      const activities = subjectActivities(subject).map(activity => activity.id);
      for (const stage of course.stages) {
        ids.push(...stage.conceptIds);
        for (const id of stage.conceptIds) expect(known.has(id), id).toBe(true);
        for (const id of stage.activityIds) expect(activities, id).toContain(id);
        for (const id of stage.scenarioIds) expect(getScenario(id), id).toBeDefined();
      }
      expect(course.stages.flatMap(stage => stage.activityIds).sort()).toEqual(activities.sort());
    }
    expect(ids.length).toBe(new Set(ids).size);
    expect([...ids].sort()).toEqual([...known].sort());
  });
  it("moves forward and back symmetrically across stage boundaries without crossing subjects", () => {
    for (const subject of subjects) {
      const ids = subject.conceptIds;
      for (const [index, id] of ids.entries()) {
        const position = curriculumPosition(id)!;
        expect(position.index).toBe(index);
        expect(position.total).toBe(ids.length);
        expect(position.previousId).toBe(ids[index - 1]);
        expect(position.nextId).toBe(ids[index + 1]);
        if (position.nextId) expect(curriculumPosition(position.nextId)?.previousId).toBe(id);
      }
    }
    expect(curriculumPosition("missing")).toBeUndefined();
    expect(getCurriculum("missing")).toBeUndefined();
    expect(getCurriculum("parallelism")).toBe(getCurriculum("javascript"));
  });
});
