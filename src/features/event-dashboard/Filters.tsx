"use client";

import { useEffect, useState, type FormEvent } from "react";
import { MAX_SEED } from "../../lib/dataset/generate";
import { parseConditions, type ExperimentConditions } from "../../lib/url-state/parse";
import { serializeConditions } from "../../lib/url-state/serialize";
import { eventCountLabel } from "./ExperimentScenario";

export function Filters({ conditions, onApply, view, targetCount = 4, pending, onPendingChange }: { conditions: ExperimentConditions; onApply: (value: ExperimentConditions) => void; view: "compare" | "explore"; targetCount?: number; pending: boolean; onPendingChange: (value: boolean) => void }) {
  const [draftCount, setDraftCount] = useState(conditions.dataset.count);
  useEffect(() => () => onPendingChange(false), [onPendingChange]);
  function readForm(form: HTMLFormElement) {
    const values = new URLSearchParams();
    new FormData(form).forEach((value, key) => values.set(key, String(value)));
    return parseConditions(values);
  }
  function change(event: FormEvent<HTMLFormElement>) {
    const next = readForm(event.currentTarget);
    setDraftCount(next.dataset.count);
    onPendingChange(!event.currentTarget.checkValidity() || serializeConditions(next) !== serializeConditions(conditions));
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onPendingChange(false);
    onApply(readForm(event.currentTarget));
  }
  return (
    <form onSubmit={submit} onChange={change} className="conditions-form" aria-label="실험 조건">
      <input type="hidden" name="repetitions" value={conditions.repetitions ?? 5} />
      <fieldset className="dataset-fields">
        <legend className="sr-only">데이터 조건</legend>
        <div className="field-grid">
          <div className="field"><label htmlFor="condition-count">데이터 규모</label><select id="condition-count" name="count" defaultValue={conditions.dataset.count} aria-describedby="large-dataset-note"><option value="10000">1만 건 · 처음이라면</option><option value="100000">10만 건 · 작업량 늘리기</option><option value="1000000">100만 건 · 큰 작업 비교</option></select></div>
          <details className="advanced-conditions"><summary>재현 설정</summary><div className="field"><label htmlFor="condition-seed">Seed</label><input id="condition-seed" name="seed" type="number" min="0" max={MAX_SEED} step="1" required defaultValue={conditions.dataset.seed} /></div>
          <div className="field"><label htmlFor="condition-strategy">공유할 전략</label><select id="condition-strategy" name="strategy" defaultValue={conditions.strategy}><option value="sync">동기 처리</option><option value="microtask">Promise Microtask</option><option value="worker">Web Worker</option></select></div></details>
          <button type="submit" data-testid="apply-conditions" hidden={view === "compare" && !pending}>{view === "explore" ? "탐색 조건 적용" : draftCount !== conditions.dataset.count ? `${eventCountLabel(draftCount)} 데이터 준비하기` : "새 조건으로 준비하기"}</button>
        </div>
        <p className="muted" id="large-dataset-note">처음에는 1만 건으로 시작하세요. 멈춤을 느끼기 어렵다면 규모를 늘려 보세요. 100만 건은 준비 전 확인이 필요합니다. {targetCount}개 실행 조건을 자동으로 비교합니다.</p>
      </fieldset>
      <fieldset hidden={view !== "explore"}>
        <legend>검색 및 정렬</legend>
        <div className="field-grid">
          <div className="field"><label htmlFor="condition-search">사용자 검색</label><input id="condition-search" name="search" type="search" maxLength={200} placeholder="예: user-00001" defaultValue={conditions.dashboard.search} /></div>
          <div className="field"><label htmlFor="condition-type">이벤트 유형</label><select id="condition-type" name="type" defaultValue={conditions.dashboard.eventType}><option value="all">전체 유형</option><option value="page_view">페이지 방문</option><option value="click">클릭</option><option value="purchase">구매</option></select></div>
          <div className="field"><label htmlFor="condition-sort">정렬 기준</label><select id="condition-sort" name="sort" defaultValue={conditions.dashboard.sort.field}><option value="timestamp">이벤트 시각</option><option value="duration">지속 시간 (duration)</option></select></div>
          <div className="field"><label htmlFor="condition-direction">정렬 방향</label><select id="condition-direction" name="direction" defaultValue={conditions.dashboard.sort.direction}><option value="desc">내림차순</option><option value="asc">오름차순</option></select></div>
        </div>
      </fieldset>
    </form>
  );
}
