import type { ExperimentConditions } from "./parse";

export function serializeConditions(conditions: ExperimentConditions): string {
  return new URLSearchParams({
    experiment: conditions.experimentId,
    generator: conditions.dataset.generatorVersion,
    count: String(conditions.dataset.count),
    seed: String(conditions.dataset.seed),
    strategy: conditions.strategy,
    repetitions: String(conditions.repetitions ?? 5),
    search: conditions.dashboard.search,
    type: conditions.dashboard.eventType,
    sort: conditions.dashboard.sort.field,
    direction: conditions.dashboard.sort.direction,
  }).toString();
}
