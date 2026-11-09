import { afterEach, describe, expect, it, vi } from "vitest";
import { runFixture } from "../../test-fixtures/run";
import { exportJson } from "./export-json";
import { csvCell, exportCsv } from "./export-csv";
import { downloadText } from "./download";
import { comparisonDifferences } from "./compare";

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
describe("run exports", () => {
  it("preserves learning metadata in exports and separates different lesson contexts", () => {
    const record = { ...runFixture(), learningContext: { lessonId: "microtasks", lessonVersion: "1.0.0", prediction: 1 } };
    expect(JSON.parse(exportJson(record)).learningContext).toEqual(record.learningContext);
    expect(exportCsv(record)).toContain('"lesson_id","lesson_version","prediction_index"');
    expect(exportCsv(record)).toContain('"microtasks","1.0.0","1"');
    expect(comparisonDifferences(record, { ...record, learningContext: { ...record.learningContext, lessonId: "main-thread" } })).toContain("학습 소주제·버전");
    expect(comparisonDifferences(record, { ...record, learningContext: { ...record.learningContext, prediction: 0 } })).toEqual([]);
  });
  it("preserves metadata/null reasons and recomputes summaries without event arrays", () => {
    const record = runFixture();
    const source = { ...record, events: [{ private: true }], conditions: { ...record.conditions, events: [1] }, environment: { ...record.environment, events: [2] } };
    const output = JSON.parse(exportJson(source));
    expect(output.samples).toEqual(record.samples);
    expect(output.environment).toEqual(record.environment);
    expect(output.summary[0].computeMs.value.median).toBe(2);
    expect(output.summary[0].renderMs.value).toBeNull();
    expect(exportJson(source)).not.toContain('"events"');
  });
  it("escapes commas, quotes and newlines and defuses user formula strings", () => {
    expect(csvCell('a,"b"\nc')).toBe('"a,""b""\nc"');
    for (const text of ["=SUM(1,2)", " +1", "-cmd", "@cmd", "\t=1", "\r=1", "＝1", "\nhello"]) expect(csvCell(text)).toBe('"\'' + text.replaceAll('"', '""') + '"');
    expect(csvCell(null)).toBe('""');
    const source = runFixture();
    const output = exportCsv({ ...source, environment: { ...source.environment, deviceDescription: '=HYPERLINK("evil")' } });
    expect(output).toContain('"compute_ms","compute_status","compute_reason"');
    expect(output).toContain('"\'=HYPERLINK(""evil"")"');
    expect(output).toContain('"unsupported","not supported"');
    expect(output.split("\r\n")).toHaveLength(4); // header, two samples, final newline
  });
  it("revokes download URLs and removes temporary anchors", () => {
    vi.useFakeTimers();
    const revoke = vi.fn(); const click = vi.fn(); const remove = vi.fn(); const append = vi.fn();
    vi.stubGlobal("URL", { createObjectURL: () => "blob:test", revokeObjectURL: revoke });
    vi.stubGlobal("document", { createElement: () => ({ click, remove }), body: { append } });
    downloadText("data", "run.json", "application/json");
    expect(click).toHaveBeenCalledOnce(); expect(remove).toHaveBeenCalledOnce();
    vi.runAllTimers(); expect(revoke).toHaveBeenCalledWith("blob:test");
  });
  it("cleans up when a download click fails and rejects invalid numeric records", () => {
    const revoke = vi.fn(); const remove = vi.fn();
    vi.stubGlobal("URL", { createObjectURL: () => "blob:test", revokeObjectURL: revoke });
    vi.stubGlobal("document", { createElement: () => ({ click: () => { throw new Error("blocked"); }, remove }), body: { append() {} } });
    expect(() => downloadText("data", "run.json", "application/json")).toThrow("blocked");
    expect(remove).toHaveBeenCalledOnce(); expect(revoke).toHaveBeenCalledWith("blob:test");
    const record = runFixture();
    const corrupted = { ...record, samples: [{ ...record.samples[0], timings: { ...record.samples[0].timings, compute: { status: "collected", value: NaN, reason: null } } }] } as typeof record;
    expect(() => exportJson(corrupted)).toThrow("형식"); expect(() => exportCsv(corrupted)).toThrow("형식");
  });
  it("warns about different environments, versions and cold/warm conditions", () => {
    const record = runFixture();
    expect(comparisonDifferences(record, { ...record, runId: "other", createdAt: "later" })).toEqual([]);
    expect(comparisonDifferences(record, { ...record, experimentVersion: "2", environment: { ...record.environment, devtools: "open" }, conditions: { ...record.conditions, targets: [{ strategy: "worker", workerMode: "cold" }] } })).toEqual(["실험 버전", "실행 조건 (cold/warm 포함)", "환경"]);
  });
});
