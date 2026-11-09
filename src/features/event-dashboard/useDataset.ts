"use client";

import { useEffect, useState } from "react";
import type { DatasetSpec } from "../../lib/dataset/types";
import { LOADING, startPreparation, type DatasetState, type PreparationWorker } from "./prepare";

export function useDataset(spec: DatasetSpec) {
  const [attempt, setAttempt] = useState(0);
  const key = `${spec.generatorVersion}/${spec.seed}/${spec.count}/${attempt}`;
  const [snapshot, setSnapshot] = useState<{ key: string; state: DatasetState }>({ key: "", state: LOADING });
  const { generatorVersion, seed, count } = spec;
  useEffect(() => startPreparation(
    { generatorVersion, seed, count },
    () => new Worker(new URL("../../workers/prepare.worker.ts", import.meta.url), { type: "module" }) as PreparationWorker,
    { requestId: crypto.randomUUID(), runId: crypto.randomUUID() },
    (state) => setSnapshot({ key, state }),
  ), [generatorVersion, seed, count, key]);
  // Hide a previous dataset immediately while its effect is being disposed.
  return { ...(snapshot.key === key ? snapshot.state : LOADING), retry: () => setAttempt((value) => value + 1) };
}
