import { GENERATOR_VERSION, MAX_SEED } from "../dataset/generate";
import type { DashboardConditions, DatasetSpec } from "../dataset/types";
import type { Strategy } from "../runs/types";

export interface ExperimentConditions {
  readonly experimentId: "main-thread";
  readonly dataset: DatasetSpec;
  readonly dashboard: DashboardConditions;
  readonly strategy: Strategy;
  readonly repetitions?: 5 | 10;
}
export const DEFAULT_CONDITIONS: ExperimentConditions = {
  experimentId: "main-thread",
  dataset: { generatorVersion: GENERATOR_VERSION, seed: 42, count: 10_000 },
  dashboard: { search: "", eventType: "all", sort: { field: "timestamp", direction: "desc" } },
  strategy: "sync",
  repetitions: 5,
};
interface Query { get(name: string): string | null }
export function parseConditions(query: Query): ExperimentConditions {
  const seedText = query.get("seed") ?? "";
  const seed = /^\d+$/.test(seedText) ? Number(seedText) : NaN;
  const count = query.get("count");
  const strategy = query.get("strategy");
  const eventType = query.get("type");
  return {
    experimentId: "main-thread",
    repetitions: query.get("repetitions") === "10" ? 10 : 5,
    dataset: {
      generatorVersion: GENERATOR_VERSION,
      seed: Number.isInteger(seed) && seed >= 0 && seed <= MAX_SEED ? seed : 42,
      count: count === "100000" ? 100_000 : count === "1000000" ? 1_000_000 : 10_000,
    },
    strategy: strategy === "microtask" || strategy === "worker" ? strategy : "sync",
    dashboard: {
      search: (query.get("search") ?? "").slice(0, 200),
      eventType: eventType === "page_view" || eventType === "click" || eventType === "purchase" ? eventType : "all",
      sort: { field: query.get("sort") === "duration" ? "duration" : "timestamp", direction: query.get("direction") === "asc" ? "asc" : "desc" },
    },
  };
}
