import type { RunRecord } from "../runs/types";
import { projectRunRecord } from "../runs/record";

type ObjectValue = Record<string, unknown>;
const object = (value: unknown): value is ObjectValue => !!value && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === "string";
const nullableText = (value: unknown) => value === null || text(value);
const number = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;
const integer = (value: unknown): value is number => number(value) && Number.isInteger(value);
const choice = (value: unknown, values: readonly unknown[]) => values.includes(value);
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(text);
function observation(value: unknown, valid: (value: unknown) => boolean): boolean {
  return object(value) && (value.status === "collected" ? valid(value.value) && value.reason === null : choice(value.status, ["unsupported", "not-collected"]) && value.value === null && text(value.reason));
}
function target(value: unknown): boolean {
  return object(value) && (value.strategy === "worker" ? choice(value.workerMode, ["cold", "warm"]) : choice(value.strategy, ["sync", "microtask"]) && value.workerMode === null);
}
function sample(value: unknown): boolean {
  if (!object(value) || !target(value) || !text(value.sampleId) || !integer(value.iteration) || !integer(value.sequence) || !choice(value.phase, ["warmup", "measurement"]) || !strings(value.contaminationReasons) || !value.contaminationReasons.every((reason) => choice(reason, ["visibility-change", "conditions-changed"]))) return false;
  const t = value.timings;
  if (!object(t) || t.unit !== "ms" || !["restore", "compute", "completion", "validation", "render"].every((key) => observation(t[key], number))) return false;
  if (!observation(value.longTasks, (v) => object(v) && integer(v.count) && number(v.totalDurationMs) && number(v.maxDurationMs))) return false;
  return value.status === "completed" ? value.resultMatches === true && value.error === null : value.status === "failed" ? choice(value.resultMatches, [false, null]) && text(value.error) : value.status === "cancelled" && value.resultMatches === null && value.error === null;
}
export function isRunRecord(value: unknown): value is RunRecord {
  if (object(value) && value.learningContext !== undefined) {
    const l = value.learningContext;
    if (!object(l) || !text(l.lessonId) || !/^[a-z0-9-]{1,80}$/.test(l.lessonId) || !text(l.lessonVersion) || l.lessonVersion.length > 40 || !l.lessonVersion.length || !(l.prediction === null || integer(l.prediction) && l.prediction <= 20)) return false;
  }
  if (!object(value) || value.schemaVersion !== 1 || !text(value.runId) || !value.runId || value.experimentId !== "main-thread" || !text(value.experimentVersion) || !text(value.createdAt) || !Number.isFinite(Date.parse(value.createdAt)) || !choice(value.status, ["completed", "failed", "cancelled"]) || !strings(value.warnings) || !observation(value.buildCommit, text) || !Array.isArray(value.summary) || !Array.isArray(value.samples) || !value.samples.every(sample)) return false;
  const c = value.conditions, e = value.environment;
  if (!object(c) || !object(c.dataset) || !object(c.dashboard) || !object(c.dashboard.sort) || !Array.isArray(c.targets) || !c.targets.length || !c.targets.every(target) || !integer(c.warmupsPerTarget) || !integer(c.repetitionsPerTarget) || !number(c.workerTimeoutMs)) return false;
  if (!text(c.dataset.generatorVersion) || !integer(c.dataset.seed) || c.dataset.seed > 0xffff_ffff || !choice(c.dataset.count, [10_000, 100_000, 1_000_000]) || !text(c.dashboard.search) || !choice(c.dashboard.eventType, ["all", "page_view", "click", "purchase"]) || !choice(c.dashboard.sort.field, ["timestamp", "duration"]) || !choice(c.dashboard.sort.direction, ["asc", "desc"])) return false;
  return object(e) && text(e.userAgent) && text(e.language) && observation(e.hardwareConcurrency, number) && ["deviceDescription", "osDescription", "throttling", "cacheConditions"].every((key) => nullableText(e[key])) && choice(e.devtools, ["open", "closed", "unknown"]) && choice(e.buildMode, ["production", "development", "profiling"]) && choice(e.initialVisibility, ["visible", "hidden"]);
}
export type StoredRun =
  | { kind: "known"; key: IDBValidKey; record: RunRecord }
  | { kind: "unsupported" | "invalid"; key: IDBValidKey; raw: unknown; reason: string };
export function decodeStoredRun(key: IDBValidKey, raw: unknown): StoredRun {
  if (object(raw) && typeof raw.schemaVersion === "number" && raw.schemaVersion > 1) return { kind: "unsupported", key, raw, reason: `미지원 실행 기록 버전 ${raw.schemaVersion}. 원본을 보존하며 집계하지 않습니다.` };
  if (!isRunRecord(raw)) return { kind: "invalid", key, raw, reason: "기록 형식을 확인할 수 없습니다. 원본을 보존하며 집계하지 않습니다." };
  return { kind: "known", key, record: projectRunRecord(raw) };
}
