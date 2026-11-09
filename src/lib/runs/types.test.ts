import { describe, expectTypeOf, it } from "vitest";
import type { ExecutionTarget, Observation, RunRecord, RunSample } from "./types";
import type { WorkerResponse } from "../../workers/protocol";

describe("shared boundary contracts", () => {
  it("requires null and an explanation for unavailable observations", () => {
    type Missing = Extract<Observation<number>, { status: "unsupported" | "not-collected" }>;
    expectTypeOf<Missing["value"]>().toEqualTypeOf<null>();
    expectTypeOf<Missing["reason"]>().toEqualTypeOf<string>();
    expectTypeOf<Extract<Observation<number>, { status: "collected" }>["value"]>().toEqualTypeOf<number>();
  });
  it("restricts cold/warm to Worker executions", () => {
    expectTypeOf<Extract<ExecutionTarget, { strategy: "worker" }>["workerMode"]>().toEqualTypeOf<"cold" | "warm">();
    expectTypeOf<Extract<ExecutionTarget, { strategy: "sync" | "microtask" }>["workerMode"]>().toEqualTypeOf<null>();
  });
  it("keeps failed results distinct and correlates every Worker response", () => {
    expectTypeOf<Extract<RunSample, { status: "failed" }>["resultMatches"]>().toEqualTypeOf<false | null>();
    expectTypeOf<WorkerResponse["requestId"]>().toEqualTypeOf<string>();
    expectTypeOf<WorkerResponse["runId"]>().toEqualTypeOf<string>();
    expectTypeOf<RunRecord["schemaVersion"]>().toEqualTypeOf<1>();
    // @ts-expect-error unavailable observations must not masquerade as zero.
    const missing: Observation<number> = { status: "unsupported", value: 0, reason: "Unsupported API" };
    void missing;
  });
});
