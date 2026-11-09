import type { AnalyticsEvent, SortSpec } from "../../lib/dataset/types";
import type { SortRequest } from "../../workers/protocol";
import { abortError, checkAbort, SampleTiming } from "../../lib/measurement/timing";
import type { StrategyResult } from "./types";

export interface SortWorker {
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  onmessageerror: ((event: MessageEvent<unknown>) => void) | null;
  postMessage(value: SortRequest): void;
  terminate(): void;
}
export type SortWorkerFactory = () => SortWorker;
interface Pending { reject(error: Error): void }

/** One request at a time. Warm clients are reused only within one run. */
export class SortWorkerClient {
  private worker: SortWorker | null = null;
  private ready = false;
  private pending: Pending | null = null;
  constructor(private factory: SortWorkerFactory, private timeoutMs = 30_000) {}

  private wait<T>(signal: AbortSignal, receive: (data: unknown, resolve: (value: T) => void, reject: (error: Error) => void) => void, send?: () => void, timeoutMs = this.timeoutMs): Promise<T> {
    checkAbort(signal);
    if (this.pending) return Promise.reject(new Error("Worker 요청이 이미 실행 중입니다."));
    return new Promise<T>((resolve, reject) => {
      const worker = this.worker!;
      const finish = (error: Error | null, value?: T) => {
        if (this.pending !== pending) return;
        this.pending = null;
        clearTimeout(timer);
        signal.removeEventListener("abort", onAbort);
        worker.onmessage = null; worker.onerror = null; worker.onmessageerror = null;
        if (error) { this.dispose(); reject(error); } else resolve(value as T);
      };
      const pending: Pending = { reject: (error) => finish(error) };
      const onAbort = () => finish(abortError());
      const timer = setTimeout(() => finish(new Error("Worker 응답 시간이 초과되었습니다.")), timeoutMs);
      this.pending = pending;
      signal.addEventListener("abort", onAbort, { once: true });
      worker.onmessage = ({ data }) => {
        if (this.pending === pending) receive(data, (value) => finish(null, value), (error) => finish(error));
      };
      worker.onerror = () => finish(new Error("정렬 Worker 오류가 발생했습니다."));
      worker.onmessageerror = () => finish(new Error("Worker 응답을 읽지 못했습니다."));
      try { send?.(); } catch (error) { finish(error instanceof Error ? error : new Error(String(error))); }
    });
  }

  async prepare(signal: AbortSignal): Promise<void> {
    checkAbort(signal);
    if (this.ready) return;
    if (this.worker) throw new Error("Worker 준비가 이미 진행 중입니다.");
    this.worker = this.factory();
    try {
      await this.wait<void>(signal, (data, resolve) => {
        if (data && typeof data === "object" && "kind" in data && data.kind === "ready") resolve();
      });
      this.ready = true;
    } catch (error) { this.dispose(); throw error; }
  }

  async execute(input: readonly AnalyticsEvent[], sort: SortSpec, runId: string, signal: AbortSignal, timing: SampleTiming, mode: "cold" | "warm"): Promise<StrategyResult> {
    checkAbort(signal);
    if (this.pending) throw new Error("Worker 요청이 이미 실행 중입니다.");
    if (mode === "warm" && !this.ready) throw new Error("warm Worker는 측정 전에 준비해야 합니다.");
    const start = timing.now();
    try {
      if (mode === "cold") await this.prepare(signal);
      checkAbort(signal);
      const requestId = crypto.randomUUID();
      const postStart = timing.now();
      return await this.wait<StrategyResult>(signal, (data, resolve, reject) => {
        if (!data || typeof data !== "object") return;
        const message = data as Record<string, unknown>;
        if (message.kind !== "sort" || message.runId !== runId || message.requestId !== requestId) return;
        // Capture arrival before response validation; verification has its own interval.
        const receivedAt = timing.now();
        if (message.ok !== true) { reject(new Error("정렬 Worker가 실패 응답을 반환했습니다.")); return; }
        const result = message.result as { events?: unknown; computeMs?: unknown } | null;
        if (!result || !Array.isArray(result.events) || typeof result.computeMs !== "number" || !Number.isFinite(result.computeMs) || result.computeMs < 0) {
          reject(new Error("올바르지 않은 Worker 정렬 응답입니다.")); return;
        }
        resolve({ events: result.events, computeMs: result.computeMs, completionMs: timing.record("completion", mode === "cold" ? start : postStart, receivedAt) });
      }, () => this.worker!.postMessage({ kind: "sort", runId, requestId, events: input, sort }), Math.max(1, this.timeoutMs - (timing.now() - start)));
    } finally {
      if (mode === "cold") this.dispose();
    }
  }

  dispose() {
    const pending = this.pending;
    if (pending) { pending.reject(abortError()); return; }
    if (this.worker) {
      this.worker.onmessage = null; this.worker.onerror = null; this.worker.onmessageerror = null;
      this.worker.terminate(); this.worker = null;
    }
    this.ready = false;
  }
}
