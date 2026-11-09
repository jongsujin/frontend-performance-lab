"use client";
import { useState } from "react";
import type { RunRecord } from "../../lib/runs/types";
import { exportJson } from "../../lib/runs/export-json";
import { exportCsv } from "../../lib/runs/export-csv";
import { downloadText, recordFilename } from "../../lib/runs/download";

export function Downloads({ record }: { record: RunRecord }) {
  const [error, setError] = useState("");
  function download(format: "json" | "csv") {
    try { downloadText(format === "json" ? exportJson(record) : exportCsv(record), recordFilename(record.runId, format), format === "json" ? "application/json;charset=utf-8" : "text/csv;charset=utf-8"); setError(""); }
    catch { setError("다운로드를 시작하지 못했습니다. 다시 시도해 주세요."); }
  }
  return <div className="downloads"><button type="button" onClick={() => download("json")}>JSON 다운로드</button><button type="button" onClick={() => download("csv")}>CSV 다운로드</button>{error && <p role="alert">{error}</p>}</div>;
}
