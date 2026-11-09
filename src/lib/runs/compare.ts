import type { RunRecord } from "./types";
import { projectRunRecord } from "./record";
export function comparisonDifferences(a: RunRecord, b: RunRecord): string[] {
  const first = projectRunRecord(a), second = projectRunRecord(b);
  const differences: string[] = [];
  if (first.learningContext?.lessonId !== second.learningContext?.lessonId || first.learningContext?.lessonVersion !== second.learningContext?.lessonVersion) differences.push("학습 소주제·버전");
  for (const [field, label] of [["experimentVersion", "실험 버전"], ["buildCommit", "빌드 커밋"], ["conditions", "실행 조건 (cold/warm 포함)"], ["environment", "환경"], ["warnings", "체험·주의 조건"]] as const) {
    if (JSON.stringify(first[field]) !== JSON.stringify(second[field])) differences.push(label);
  }
  return differences;
}
export function hasUnknownEnvironment(record: RunRecord): boolean {
  const e = record.environment;
  return record.buildCommit.value === null || e.hardwareConcurrency.value === null || !e.deviceDescription || !e.osDescription || !e.throttling || !e.cacheConditions || e.devtools === "unknown";
}
