import { getLesson, lessonPath, type Lesson } from "../../content/learning/catalog";
import { summarizeSamples } from "../../lib/measurement/statistics";
import type { RunRecord } from "../../lib/runs/types";
import { serializeConditions } from "../../lib/url-state/serialize";
import { isValidSample } from "../experiment-runner/machine";

export function contextMatchesLesson(record: RunRecord, lesson: Lesson): boolean {
  const keys = (targets: RunRecord["conditions"]["targets"]) => targets.map((t) => `${t.strategy}/${t.workerMode}`).sort();
  return record.learningContext?.lessonId === lesson.id && record.learningContext.lessonVersion === lesson.version && JSON.stringify(keys(record.conditions.targets)) === JSON.stringify(keys(lesson.targets));
}
export function readLessonRun(record: RunRecord, lesson: Lesson): { status: "ready" | "incomplete" | "unavailable"; partial: boolean; observations: string[] } {
  if (!contextMatchesLesson(record, lesson)) return { status: "unavailable", partial: false, observations: [] };
  if (record.status !== "completed") return { status: "incomplete", partial: false, observations: [] };
  const summary = summarizeSamples(record.samples, lesson.targets);
  if (summary.some((item) => !item.validSampleCount)) return { status: "unavailable", partial: false, observations: [] };
  const partial = summary.some((item) => item.validSampleCount < record.conditions.repetitionsPerTarget);
  const metric = (strategy: string, mode: string | null, field: "computeMs" | "completionMs") => {
    const value = summary.find((item) => item.strategy === strategy && item.workerMode === mode)?.[field];
    return value?.status === "collected" ? `${value.value.median.toFixed(2)} ms (n=${value.value.count})` : "미수집";
  };
  const observations: string[] = [];
  if (lesson.id === "main-thread" || lesson.id === "microtasks") {
    observations.push(`계산 시간 중앙값: 동기 ${metric("sync", null, "computeMs")} · Promise ${metric("microtask", null, "computeMs")}.`);
    if (lesson.id === "main-thread") {
      const valid = record.samples.filter(isValidSample);
      const collected = valid.filter((sample) => sample.longTasks.status === "collected");
      const observed = collected.filter((sample) => sample.longTasks.value!.count > 0);
      observations.push(collected.length ? `Long Task 관측을 수집한 유효 표본 ${collected.length}개 중 ${observed.length}개에서 핵심 완료 구간과 겹치는 메인 스레드 Long Task가 관측됐습니다. 입력 지연 시간은 아닙니다.` : "이 실행은 Long Task 관측값이 없어 긴 작업의 유무를 수치로 판정할 수 없습니다.");
    }
  } else if (lesson.id === "web-workers") {
    observations.push(`전체 완료 시간 중앙값: 동기 ${metric("sync", null, "completionMs")} · Worker cold ${metric("worker", "cold", "completionMs")} · Worker warm ${metric("worker", "warm", "completionMs")}.`);
    observations.push("위 수치는 완료까지 걸린 시간입니다. 입력창과 화살표에서 직접 관찰한 반응을 함께 돌아보세요. 이 값으로 입력 지연 개선율을 계산할 수는 없습니다.");
  } else {
    observations.push(`Worker cold 중앙값: 내부 계산 ${metric("worker", "cold", "computeMs")} / 전체 완료 ${metric("worker", "cold", "completionMs")}.`);
    observations.push(`Worker warm 중앙값: 내부 계산 ${metric("worker", "warm", "computeMs")} / 전체 완료 ${metric("worker", "warm", "completionMs")}. 두 경계의 차이는 순수 복사 시간이 아닙니다.`);
  }
  return { status: "ready", partial, observations };
}

/** Restore data/sort/repetition settings, never personal environment; requires a new run. */
export function retryLessonHref(record: RunRecord, count: 10_000 | 100_000 | 1_000_000): string | null {
  const lesson = record.learningContext && getLesson(record.learningContext.lessonId);
  if (!lesson) return null;
  const strategy = record.conditions.targets[0].strategy;
  return `${lessonPath(lesson.id)}?${serializeConditions({ experimentId: "main-thread", dataset: { ...record.conditions.dataset, count }, dashboard: record.conditions.dashboard, strategy, repetitions: record.conditions.repetitionsPerTarget === 10 ? 10 : 5 })}`;
}
