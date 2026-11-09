"use client";

import type { FormEvent } from "react";
import { MAX_SEED } from "../../lib/dataset/generate";
import { parseConditions, type ExperimentConditions } from "../../lib/url-state/parse";

export function Filters({ conditions, onApply, view, targetCount = 4 }: { conditions: ExperimentConditions; onApply: (value: ExperimentConditions) => void; view: "compare" | "explore"; targetCount?: number }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) => values.set(key, String(value)));
    onApply(parseConditions(values));
  }
  return (
    <form onSubmit={submit} className="conditions-form" aria-label="실험 조건">
      <fieldset className="dataset-fields">
        <legend className="sr-only">데이터 조건</legend>
        <div className="field-grid">
          <div className="field"><label htmlFor="condition-count">데이터 규모</label><select id="condition-count" name="count" defaultValue={conditions.dataset.count} aria-describedby="large-dataset-note"><option value="10000">1만 건</option><option value="100000">10만 건</option><option value="1000000">100만 건</option></select></div>
          <details className="advanced-conditions"><summary>재현 설정</summary><div className="field"><label htmlFor="condition-seed">Seed</label><input id="condition-seed" name="seed" type="number" min="0" max={MAX_SEED} step="1" required defaultValue={conditions.dataset.seed} /></div>
          <div className="field"><label htmlFor="condition-strategy">공유할 전략</label><select id="condition-strategy" name="strategy" defaultValue={conditions.strategy}><option value="sync">동기 처리</option><option value="microtask">Promise Microtask</option><option value="worker">Web Worker</option></select></div></details>
          <button type="submit">조건 적용</button>
        </div>
        <p className="muted" id="large-dataset-note">100만 건은 준비 전 확인이 필요합니다. 이 실험은 {targetCount}개 실행 조건을 비교합니다.</p>
      </fieldset>
      <fieldset hidden={view !== "explore"}>
        <legend>검색 및 정렬</legend>
        <div className="field-grid">
          <div className="field"><label htmlFor="condition-search">사용자 검색</label><input id="condition-search" name="search" type="search" maxLength={200} placeholder="예: user-00001" defaultValue={conditions.dashboard.search} /></div>
          <div className="field"><label htmlFor="condition-type">이벤트 유형</label><select id="condition-type" name="type" defaultValue={conditions.dashboard.eventType}><option value="all">전체 유형</option><option value="page_view">page_view</option><option value="click">click</option><option value="purchase">purchase</option></select></div>
          <div className="field"><label htmlFor="condition-sort">정렬 기준</label><select id="condition-sort" name="sort" defaultValue={conditions.dashboard.sort.field}><option value="timestamp">이벤트 시각</option><option value="duration">Duration</option></select></div>
          <div className="field"><label htmlFor="condition-direction">정렬 방향</label><select id="condition-direction" name="direction" defaultValue={conditions.dashboard.sort.direction}><option value="desc">내림차순</option><option value="asc">오름차순</option></select></div>
        </div>
      </fieldset>
      {view === "explore" && <button className="primary-button" type="submit">탐색 조건 적용</button>}
    </form>
  );
}
