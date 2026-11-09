import type { ExecutionTarget, RunSample, RunState } from "../../lib/runs/types";

const transitions: Record<RunState, readonly RunState[]> = {
  idle: ["preparing"], preparing: ["warming", "failed", "cancelled"],
  warming: ["running", "collecting", "failed", "cancelled"], running: ["collecting", "failed", "cancelled"],
  collecting: ["running", "warming", "completed", "failed", "cancelled"],
  completed: ["preparing"], failed: ["preparing"], cancelled: ["preparing"],
};
export function transition(state: RunState, next: RunState): RunState {
  if (!transitions[state].includes(next)) throw new Error(`허용하지 않는 실행 상태: ${state} → ${next}`);
  return next;
}
export function isValidSample(sample: RunSample): boolean {
  return sample.phase === "measurement" && sample.status === "completed" && sample.resultMatches && sample.contaminationReasons.length === 0;
}
export function executionOrder(targets: readonly ExecutionTarget[], iteration: number): ExecutionTarget[] {
  if (!targets.length) return [];
  const offset = iteration % targets.length;
  return [...targets.slice(offset), ...targets.slice(0, offset)];
}
export const DEFAULT_TARGETS: readonly ExecutionTarget[] = [
  { strategy: "sync", workerMode: null }, { strategy: "microtask", workerMode: null },
  { strategy: "worker", workerMode: "cold" }, { strategy: "worker", workerMode: "warm" },
];
