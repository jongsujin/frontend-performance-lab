import { GENERATOR_VERSION, generateDataset, isDatasetSpec } from "../lib/dataset/generate";
import type { PrepareResponse } from "./protocol";

self.onmessage = ({ data }: MessageEvent<unknown>) => {
  if (!data || typeof data !== "object") return;
  const message = data as Record<string, unknown>;
  if (message.kind !== "prepare" || typeof message.requestId !== "string" || typeof message.runId !== "string") return;
  const identity = { kind: "prepare" as const, requestId: message.requestId, runId: message.runId };
  let response: PrepareResponse;
  if (!isDatasetSpec(message.dataset)) {
    const version = message.dataset && typeof message.dataset === "object" && "generatorVersion" in message.dataset ? message.dataset.generatorVersion : null;
    response = { ...identity, ok: false, error: {
      code: version && version !== GENERATOR_VERSION ? "UNSUPPORTED_VERSION" : "INVALID_REQUEST",
      message: "지원하지 않는 데이터 버전 또는 생성 조건입니다.",
    } };
  } else {
    try {
      response = { ...identity, ok: true, result: { dataset: message.dataset, events: generateDataset(message.dataset) } };
    } catch {
      response = { ...identity, ok: false, error: { code: "COMPUTE_FAILED", message: "데이터 생성에 실패했습니다." } };
    }
  }
  self.postMessage(response);
};
