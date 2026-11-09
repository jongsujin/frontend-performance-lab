import type { AnalyticsEvent, DatasetSpec, EventType } from "./types";

export const GENERATOR_VERSION = "mulberry32-v1";
export const BASE_TIME_MS = Date.UTC(2025, 0, 1);
export const DATASET_COUNTS = [10_000, 100_000, 1_000_000] as const;
export const MAX_SEED = 0xffff_ffff;

export function isDatasetSpec(value: unknown): value is DatasetSpec {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<DatasetSpec>;
  return candidate.generatorVersion === GENERATOR_VERSION &&
    Number.isInteger(candidate.seed) && candidate.seed! >= 0 && candidate.seed! <= MAX_SEED &&
    DATASET_COUNTS.some((count) => count === candidate.count);
}

/** mulberry32 with unsigned 32-bit state. Changes to the algorithm, ranges,
 * field generation order or base time require a new generator version.
 */
export function generateDataset(spec: DatasetSpec): AnalyticsEvent[] {
  if (!isDatasetSpec(spec)) throw new Error("지원하지 않는 데이터 버전 또는 생성 조건입니다.");
  let state = spec.seed;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  const types: readonly EventType[] = ["page_view", "click", "purchase"];
  return Array.from({ length: spec.count }, (_, index) => ({
    id: `event-${String(index + 1).padStart(7, "0")}`,
    userId: `user-${String(Math.floor(random() * 10_000) + 1).padStart(5, "0")}`,
    type: types[Math.floor(random() * types.length)],
    timestamp: BASE_TIME_MS - Math.floor(random() * 30 * 86400_000),
    duration: Math.floor(random() * 60_001),
  }));
}
