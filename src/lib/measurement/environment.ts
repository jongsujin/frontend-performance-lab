import type { RunEnvironment, Observation } from "../runs/types";
import { collected, missing } from "./timing";

export type ManualEnvironment = Pick<RunEnvironment, "deviceDescription" | "osDescription" | "throttling" | "devtools" | "cacheConditions">;
export const DEFAULT_MANUAL_ENVIRONMENT: ManualEnvironment = { deviceDescription: null, osDescription: null, throttling: null, devtools: "unknown", cacheConditions: null };
export function captureEnvironment(manual: ManualEnvironment = DEFAULT_MANUAL_ENVIRONMENT): RunEnvironment {
  return {
    ...manual,
    userAgent: navigator.userAgent,
    language: navigator.language,
    hardwareConcurrency: Number.isFinite(navigator.hardwareConcurrency) ? collected(navigator.hardwareConcurrency) : missing("CPU 논리 코어 수를 확인할 수 없습니다."),
    buildMode: process.env.NODE_ENV === "production" ? "production" : "development",
    initialVisibility: document.visibilityState === "visible" ? "visible" : "hidden",
  };
}
export function captureBuildCommit(): Observation<string> {
  const commit = process.env.NEXT_PUBLIC_BUILD_COMMIT;
  return commit && commit !== "unknown" ? collected(commit) : missing("빌드 커밋을 확인할 수 없습니다.");
}
