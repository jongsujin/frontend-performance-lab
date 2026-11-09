import type { AnalyticsEvent, DatasetSpec, SortSpec } from "../lib/dataset/types";

interface MessageIdentity {
  readonly requestId: string;
  readonly runId: string;
}
export type PrepareRequest = MessageIdentity & {
  readonly kind: "prepare";
  readonly dataset: DatasetSpec;
};
export type SortRequest = MessageIdentity & {
  readonly kind: "sort";
  readonly events: readonly AnalyticsEvent[];
  readonly sort: SortSpec;
};
export type WorkerRequest = PrepareRequest | SortRequest;
export interface WorkerFailure {
  readonly code: "INVALID_REQUEST" | "UNSUPPORTED_VERSION" | "COMPUTE_FAILED";
  readonly message: string;
}
type Outcome<T> =
  | { readonly ok: true; readonly result: T }
  | { readonly ok: false; readonly error: WorkerFailure };
export type PrepareResponse = MessageIdentity & { readonly kind: "prepare" } & Outcome<{
  readonly events: readonly AnalyticsEvent[];
  readonly dataset: DatasetSpec;
}>;
export type SortResponse = MessageIdentity & { readonly kind: "sort" } & Outcome<{
  readonly events: readonly AnalyticsEvent[];
  /** Duration measured entirely in the Worker's own clock domain. */
  readonly computeMs: number;
}>;
export type WorkerResponse = PrepareResponse | SortResponse;
/** A ready message is a lifecycle event, not a response to a request. */
export interface WorkerReady { readonly kind: "ready" }
export type WorkerMessage = WorkerReady | WorkerResponse;
