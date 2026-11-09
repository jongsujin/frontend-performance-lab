import type { AnalyticsEvent, SortSpec } from "../lib/dataset/types";
import { sortEvents } from "../lib/dataset/operations";
import type { SortResponse } from "./protocol";

self.onmessage = ({ data }: MessageEvent<unknown>) => {
  if (!data || typeof data !== "object") return;
  const request = data as Record<string, unknown>;
  if (request.kind !== "sort" || typeof request.runId !== "string" || typeof request.requestId !== "string") return;
  const identity = { kind: "sort" as const, runId: request.runId, requestId: request.requestId };
  let response: SortResponse;
  const sort = request.sort as Partial<SortSpec> | null;
  if (!Array.isArray(request.events) || !sort || !["timestamp", "duration"].includes(sort.field ?? "") || !["asc", "desc"].includes(sort.direction ?? "")) {
    response = { ...identity, ok: false, error: { code: "INVALID_REQUEST", message: "올바르지 않은 정렬 요청입니다." } };
  } else {
    try {
      const start = performance.now();
      const events = sortEvents(request.events as AnalyticsEvent[], sort as SortSpec);
      response = { ...identity, ok: true, result: { events, computeMs: performance.now() - start } };
    } catch {
      response = { ...identity, ok: false, error: { code: "COMPUTE_FAILED", message: "Worker 정렬에 실패했습니다." } };
    }
  }
  self.postMessage(response);
};
self.postMessage({ kind: "ready" });
