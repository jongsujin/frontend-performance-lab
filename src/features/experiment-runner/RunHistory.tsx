"use client";
import { CodeWindow } from "../code/CodeWindow";
import Link from "next/link";
import { useEffect, useState } from "react";
import { RunRepository } from "../../lib/storage/runs";
import type { StoredRun } from "../../lib/storage/validate";
import { comparisonDifferences, hasUnknownEnvironment } from "../../lib/runs/compare";
import { downloadText } from "../../lib/runs/download";
import { Results } from "./Results";
import { Downloads } from "./Downloads";
import { getLesson, lessonPath } from "../../content/learning/catalog";
import { LearningHeader } from "../learning/LearningHeader";

export function RunHistory() {
  const [entries, setEntries] = useState<StoredRun[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [detailId, setDetailId] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    new RunRepository().list().then((values) => { if (active) { setEntries(values); setSelected((current) => current.filter((id) => values.some((entry) => entry.kind === "known" && entry.record.runId === id))); setError(""); setLoading(false); } }).catch((cause) => { if (active) { setError(`실행 기록을 불러오지 못했습니다. ${cause instanceof Error ? cause.message : ""}`); setLoading(false); } });
    return () => { active = false; };
  }, [revision]);
  function refresh() { setLoading(true); setRevision((value) => value + 1); }
  async function remove(key?: IDBValidKey) {
    if (key === undefined && !window.confirm("이 브라우저의 모든 실행 기록을 삭제할까요? 미지원 원본 기록도 삭제됩니다.")) return;
    setWorking(true);
    try {
      const repository = new RunRepository();
      if (key === undefined) await repository.clear(); else await repository.delete(key);
      setSelected([]); setDetailId(null); refresh();
    } catch (cause) { setError(`삭제하지 못했습니다. ${cause instanceof Error ? cause.message : ""}`); }
    finally { setWorking(false); }
  }
  const known = entries.filter((entry) => entry.kind === "known");
  const detail = known.find((entry) => entry.record.runId === detailId)?.record;
  const compared = known.filter((entry) => selected.includes(entry.record.runId)).map((entry) => entry.record);
  const differences = compared.length === 2 ? comparisonDifferences(compared[0], compared[1]) : [];
  function toggle(id: string) { setSelected((values) => values.includes(id) ? values.filter((value) => value !== id) : values.length < 2 ? [...values, id] : values); }
  function rawDownload(entry: Exclude<StoredRun, { kind: "known" }>) {
    try { downloadText(JSON.stringify(entry.raw, null, 2), "performance-lab-unrecognized-record.json", "application/json;charset=utf-8"); }
    catch { setError("원본 다운로드를 시작하지 못했습니다."); }
  }
  return <>
    <LearningHeader />
    <section className="dashboard-intro"><p className="eyebrow">LOCAL RUNS</p><h1>측정 기록</h1><p className="lead">정렬 비교 실험의 조건과 측정값을 이 브라우저에 저장합니다. 퀴즈·상황 풀이·React 상태 실습은 저장되지 않습니다. 기록은 JSON·CSV로 내려받을 수 있습니다.</p></section>
    <div className="history-actions"><button onClick={refresh} disabled={loading || working}>기록 다시 불러오기</button><button onClick={() => remove()} disabled={!entries.length || loading || working}>모든 기록 삭제</button></div>
    {loading && <p role="status">실행 기록을 불러오는 중…</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && !entries.length && <p className="empty-state">저장된 실행 기록이 없습니다. 실험을 완료하면 여기에 표시됩니다.</p>}
    {!!entries.length && <p>비교할 기록을 최대 2개 선택하세요. 서로 다른 환경·버전·조건은 동일 조건 비교에 포함하지 않습니다.</p>}
    <div className="history-list">{entries.map((entry) => entry.kind === "known" ? <article className="history-card" data-testid="history-entry" key={JSON.stringify(entry.key)}>
      <label><input type="checkbox" aria-label={`기록 선택 ${entry.record.runId}`} checked={selected.includes(entry.record.runId)} disabled={working || (!selected.includes(entry.record.runId) && selected.length >= 2)} onChange={() => toggle(entry.record.runId)} /> 비교 선택</label>
      <h2>{new Date(entry.record.createdAt).toISOString().replace("T", " ").replace("Z", " UTC")}</h2>
      {entry.record.learningContext && <p className="history-lesson">소주제: {getLesson(entry.record.learningContext.lessonId) ? <Link href={lessonPath(entry.record.learningContext.lessonId)}>{getLesson(entry.record.learningContext.lessonId)!.title}</Link> : entry.record.learningContext.lessonId} · 해설 {entry.record.learningContext.lessonVersion}</p>}
      <p>{entry.record.conditions.dataset.count.toLocaleString("ko-KR")}건 · seed {entry.record.conditions.dataset.seed} · {entry.record.status} · 실험 {entry.record.experimentVersion}</p>
      <p className="muted">{entry.record.runId} · {entry.record.environment.buildMode} · DevTools {entry.record.environment.devtools}</p>
      <div className="history-actions"><button onClick={() => setDetailId(entry.record.runId)}>상세 보기</button><button disabled={working} onClick={() => remove(entry.key)}>이 기록 삭제</button></div>
      <Downloads record={entry.record} />
    </article> : <article className="history-card" data-testid="unknown-entry" key={JSON.stringify(entry.key)}><h2>확인할 수 없는 실행 기록</h2><p role="status">{entry.reason}</p><div className="history-actions"><button onClick={() => rawDownload(entry)}>원본 JSON 다운로드</button><button disabled={working} onClick={() => remove(entry.key)}>이 기록 삭제</button></div></article>)}</div>
    {detail && <section className="history-detail" aria-label="실행 기록 상세"><h2>실행 기록 상세</h2><p>{detail.runId} · {detail.createdAt}</p><Results record={detail} /><details><summary>환경·조건·원본 JSON</summary><CodeWindow filename="saved-run.json" language="JSON" source={JSON.stringify(detail, null, 2)} testId="history-record" /></details></section>}
    {compared.length === 2 && <section className="history-comparison" aria-label="선택 기록 비교">
      <h2>선택 기록 비교</h2>
      {differences.length ? <p role="alert">동일 조건 비교 불가: {differences.join(", ")}이 다릅니다. 각 기록의 상세에서 별도로 확인해 주세요.</p> : <>
        <p>기록된 조건과 환경이 같습니다. 실제 기기 상태와 부하까지 같음을 보장하지 않습니다.</p>
        {compared.some(hasUnknownEnvironment) && <p role="status">미기록 환경 항목이 있습니다. 직접 비교 결과를 일반화하지 마세요.</p>}
        {compared.map((record) => <article key={record.runId}><h3>{record.createdAt} · {record.runId}</h3><Results record={record} /></article>)}
      </>}
    </section>}
  </>;
}
