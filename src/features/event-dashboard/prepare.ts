import { isDatasetSpec } from "../../lib/dataset/generate";
import type { AnalyticsEvent, DatasetSpec } from "../../lib/dataset/types";
import type { PrepareRequest, PrepareResponse } from "../../workers/protocol";

export interface PreparationWorker {
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  onerror: ((event: Event) => void) | null;
  onmessageerror: ((event: MessageEvent<unknown>) => void) | null;
  postMessage(message: PrepareRequest): void;
  terminate(): void;
}
export type DatasetState =
  | { readonly status: "loading"; readonly events: null; readonly error: null }
  | { readonly status: "ready"; readonly events: readonly AnalyticsEvent[]; readonly error: null }
  | { readonly status: "failed"; readonly events: null; readonly error: string };
export const LOADING: DatasetState = { status: "loading", events: null, error: null };

function validResult(value: unknown, spec: DatasetSpec): value is Extract<PrepareResponse, { ok: true }>["result"] {
  if (!value || typeof value !== "object") return false;
  const result = value as { dataset?: unknown; events?: unknown };
  return isDatasetSpec(result.dataset) && result.dataset.seed === spec.seed && result.dataset.count === spec.count &&
    Array.isArray(result.events) && result.events.length === spec.count && result.events.every((event: Partial<AnalyticsEvent> | null) =>
      event && typeof event.id === "string" && typeof event.userId === "string" &&
      ["page_view", "click", "purchase"].includes(event.type ?? "") &&
      typeof event.timestamp === "number" && Number.isFinite(event.timestamp) &&
      typeof event.duration === "number" && Number.isFinite(event.duration) && event.duration >= 0,
    );
}

/** Exactly one request per short-lived preparation Worker. Disposing makes late
 * responses inert and releases the Worker on every terminal path.
 */
export function startPreparation(
  spec: DatasetSpec,
  createWorker: () => PreparationWorker,
  identity: { requestId: string; runId: string },
  onState: (state: DatasetState) => void,
  timeoutMs = 30_000,
): () => void {
  let worker: PreparationWorker | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    clearTimeout(timer);
    if (worker) {
      worker.onmessage = null;
      worker.onerror = null;
      worker.onmessageerror = null;
      worker.terminate();
    }
  };
  const fail = (error: string) => {
    if (disposed) return;
    dispose();
    onState({ status: "failed", events: null, error });
  };
  onState(LOADING);
  try {
    worker = createWorker();
    worker.onmessage = ({ data }) => {
      if (disposed || !data || typeof data !== "object") return;
      const message = data as Partial<PrepareResponse>;
      if (message.kind !== "prepare" || message.requestId !== identity.requestId || message.runId !== identity.runId) return;
      if (message.ok === false) {
        fail(message.error?.message || "데이터 준비에 실패했습니다.");
      } else if (message.ok === true && validResult(message.result, spec)) {
        const events = message.result.events;
        dispose();
        onState({ status: "ready", events, error: null });
      } else {
        fail("올바르지 않은 데이터 응답입니다.");
      }
    };
    worker.onerror = () => fail("데이터 준비 Worker를 실행하지 못했습니다.");
    worker.onmessageerror = () => fail("데이터 준비 응답을 읽지 못했습니다.");
    timer = setTimeout(() => fail("데이터 준비 시간이 30초를 초과했습니다. 규모를 줄이거나 다시 시도해 주세요."), timeoutMs);
    worker.postMessage({ kind: "prepare", ...identity, dataset: spec });
  } catch {
    fail("이 브라우저에서 데이터 준비 Worker를 시작하지 못했습니다.");
  }
  return dispose;
}
