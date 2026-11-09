import { isRunRecord } from "../storage/validate";
import type { RunRecord } from "./types";
import { projectRunRecord } from "./record";
import { isValidSample } from "../../features/experiment-runner/machine";

export function csvCell(value: string | number | boolean | null): string {
  let text = value === null ? "" : String(value);
  // Protect user text while retaining numeric cells. Quotes/newlines are RFC4180 escaped.
  if (typeof value === "string" && (/^[\s\u0000]*[=+\-@＝＋－＠]/u.test(text) || /^[\t\r\n\u0000]/u.test(text))) text = "'" + text;
  return `"${text.replaceAll('"', '""')}"`;
}
export function exportCsv(input: RunRecord): string {
  if (!isRunRecord(input)) throw new Error("내보낼 기록 형식이 올바르지 않습니다.");
  const r = projectRunRecord(input);
  const fields = ["restore", "compute", "completion", "validation", "render"] as const;
  const header = ["schema_version", "run_id", "experiment_id", "experiment_version", "created_at", "build_commit", "build_commit_status", "build_commit_reason", "generator_version", "seed", "count", "search", "event_type", "sort", "direction", "warmups", "repetitions", "worker_timeout_ms", "user_agent", "language", "hardware_concurrency", "hardware_concurrency_status", "hardware_concurrency_reason", "target_conditions", "device", "os", "throttling", "devtools", "cache", "build_mode", "initial_visibility", "warnings", "run_status", "sample_id", "strategy", "worker_mode", "phase", "iteration", "sequence", "sample_status", "result_matches", "included", "contamination", "error", ...fields.flatMap((field) => [`${field}_ms`, `${field}_status`, `${field}_reason`]), "long_task_count", "long_task_total_ms", "long_task_max_ms", "long_task_status", "long_task_reason"];
  const rows = r.samples.map((s) => [
    r.schemaVersion, r.runId, r.experimentId, r.experimentVersion, r.createdAt, r.buildCommit.value, r.buildCommit.status, r.buildCommit.reason,
    r.conditions.dataset.generatorVersion, r.conditions.dataset.seed, r.conditions.dataset.count, r.conditions.dashboard.search, r.conditions.dashboard.eventType, r.conditions.dashboard.sort.field, r.conditions.dashboard.sort.direction, r.conditions.warmupsPerTarget, r.conditions.repetitionsPerTarget, r.conditions.workerTimeoutMs,
    r.environment.userAgent, r.environment.language, r.environment.hardwareConcurrency.value, r.environment.hardwareConcurrency.status, r.environment.hardwareConcurrency.reason, JSON.stringify(r.conditions.targets), r.environment.deviceDescription, r.environment.osDescription, r.environment.throttling, r.environment.devtools, r.environment.cacheConditions, r.environment.buildMode, r.environment.initialVisibility, r.warnings.join("; "), r.status,
    s.sampleId, s.strategy, s.workerMode, s.phase, s.iteration, s.sequence, s.status, s.resultMatches, isValidSample(s), s.contaminationReasons.join("; "), s.error,
    ...fields.flatMap((field) => [s.timings[field].value, s.timings[field].status, s.timings[field].reason]),
    s.longTasks.value?.count ?? null, s.longTasks.value?.totalDurationMs ?? null, s.longTasks.value?.maxDurationMs ?? null, s.longTasks.status, s.longTasks.reason,
  ]);
  header.push("lesson_id", "lesson_version", "prediction_index");
  for (const row of rows) row.push(r.learningContext?.lessonId ?? null, r.learningContext?.lessonVersion ?? null, r.learningContext?.prediction ?? null);
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
