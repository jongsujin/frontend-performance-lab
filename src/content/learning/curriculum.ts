import data from "./curriculum-data.json";
import { getSubject, subjectForConcept } from "./subjects";

export interface CurriculumStage {
  id: string;
  title: string;
  goal: string;
  conceptIds: string[];
  activityIds: string[];
  scenarioIds: string[];
}
export interface Curriculum {
  prerequisite: string;
  readyWhen: string;
  stages: CurriculumStage[];
  challenge: { prompt: string; criteria: string[] };
}
const curricula = data as Record<string, Curriculum>;
export const getCurriculum = (id: string) => {
  const subject = getSubject(id);
  return subject ? curricula[subject.id] : undefined;
};
export function curriculumPosition(conceptId: string) {
  const subject = subjectForConcept(conceptId);
  if (!subject) return undefined;
  const curriculum = curricula[subject.id];
  const ids = curriculum.stages.flatMap(stage => stage.conceptIds);
  const index = ids.indexOf(conceptId);
  if (index < 0) return undefined;
  return { subject, curriculum, stage: curriculum.stages.find(stage => stage.conceptIds.includes(conceptId))!, index, total: ids.length, previousId: ids[index - 1], nextId: ids[index + 1] };
}
