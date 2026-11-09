import type { RunRecord } from "./types";
import { projectRunRecord } from "./record";
import { isRunRecord } from "../storage/validate";
export function exportJson(record: RunRecord): string { if (!isRunRecord(record)) throw new Error("내보낼 기록 형식이 올바르지 않습니다."); return JSON.stringify(projectRunRecord(record), null, 2); }
