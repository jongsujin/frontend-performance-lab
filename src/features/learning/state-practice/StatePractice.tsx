"use client";

import { useState, type MouseEvent } from "react";
import { replaceThree, updateThree } from "./updates";

function goTo(event: MouseEvent<HTMLAnchorElement>) {
  const target = document.getElementById(event.currentTarget.hash.slice(1));
  if (target) { event.preventDefault(); target.focus(); target.scrollIntoView({ block: "start" }); }
}

type PracticeSources = { replace: string; updater: string };

function CounterPanel({ mode, onRun, source }: { mode: "replace" | "updater"; onRun: () => void; source: string }) {
  const [count, setCount] = useState(0);
  const [prediction, setPrediction] = useState("");
  const [observation, setObservation] = useState<{ before: number; prediction: string; attempt: number } | null>(null);
  const title = mode === "replace" ? "값을 직접 전달하기" : "업데이터 함수 전달하기";
  function run() {
    // Capture the value from this committed render and the optional prediction.
    setObservation({ before: count, prediction, attempt: (observation?.attempt ?? 0) + 1 });
    if (mode === "replace") replaceThree(count, setCount);
    else updateThree(setCount);
    onRun();
  }
  return <section className="state-counter" aria-labelledby={`${mode}-title`} data-testid={`counter-${mode}`}>
    <h3 id={`${mode}-title`}>{title}</h3>
    <pre className="practice-code" tabIndex={0}><code data-testid="panel-source">{source}</code></pre>
    <p className="state-count">현재 수량 <strong data-testid="count">{count}</strong><span>개</span></p>
    <label className="practice-prediction" htmlFor={`${mode}-prediction`}>다음 클릭 후 수량 예상 (선택)<input id={`${mode}-prediction`} type="number" min="0" step="1" value={prediction} onChange={(event) => setPrediction(event.target.value)} placeholder="비워 두고 실행해도 됩니다" /></label>
    <button type="button" onClick={run}>+3 실행 · {title}</button>
    <div role="status" aria-live="polite" aria-atomic="true" className="practice-observation">
      {observation ? <><p data-testid="observation">{observation.attempt}회 실행 · 이전 {observation.before}개 → 이후 {count}개 · 변화 +{count - observation.before}개</p><p>실행 당시 예상: {observation.prediction === "" ? "선택하지 않음" : `${observation.prediction}개`}{observation.prediction !== "" && (Number(observation.prediction) === count ? " · 예상한 수량과 일치합니다." : " · 예상한 수량과 다릅니다. 아래 풀이를 확인해 보세요.")}</p></> : <p>아직 실행하지 않았습니다. 두 장바구니는 서로 독립적으로 동작합니다.</p>}
    </div>
    {observation && <div className="practice-explanation" data-testid="explanation"><h4>실제 숫자를 코드에 대입해 보면</h4><p className="muted">실행 직전 수량({observation.before})을 대입한 과정입니다.</p><pre className="practice-code" tabIndex={0}><code data-testid="substitution">{mode === "replace"
      ? Array(3).fill(`setCount(${observation.before} + 1); // ${observation.before + 1}로 바꾸기`).join("\n")
      : [0, 1, 2].map((offset) => `${observation.before + offset} + 1 → ${observation.before + offset + 1}`).join("\n")}</code></pre>
      {mode === "replace" ? <><p>버튼을 누른 시점에 count는 {observation.before}이었습니다. setCount를 호출해도 현재 실행 중인 함수 안의 count 값은 즉시 바뀌지 않습니다. 따라서 세 줄 모두 수량을 {observation.before + 1}로 바꿔 달라는 똑같은 요청을 보낸 셈입니다.</p><p>이처럼 각 렌더링 시점에 고정된 상태 값을 <strong>상태 스냅샷(State Snapshot)</strong>이라고 부릅니다.</p></> : <><p>함수를 전달하면 React가 대기열(큐)에서 앞선 계산 결과를 다음 함수의 인자로 넘겨줍니다. 1을 더한 결과에 이어서 1을 더하므로 세 번의 호출이 차례대로 누적됩니다.</p><p>이렇게 이전 결과를 받아 다음 값을 계산하는 함수를 <strong>업데이터 함수(Updater Function)</strong>라고 부릅니다.</p></>}
      <p>다음 클릭은 지금 화면에 보이는 수량({count}개)에서 시작합니다. 한 번 더 눌러 확인해 보세요.</p></div>}
  </section>;
}

function PracticeSession({ sources }: { sources: PracticeSources }) {
  const [hasRun, setHasRun] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);
  return <>
    <div className="state-counter-grid"><CounterPanel source={sources.replace} mode="replace" onRun={() => setHasRun(true)} /><CounterPanel source={sources.updater} mode="updater" onRun={() => setHasRun(true)} /></div>
    {hasRun && <section className="learning-interpretation" aria-labelledby="state-reflection"><h2 id="state-reflection">04 원리 정리와 다른 상황에 적용하기</h2><p>관찰한 값은 버튼을 누르기 직전 수량과 React가 화면에 반영한 뒤의 수량입니다.</p><p>같은 버튼을 한 번 더 누르면 어떤 수량에서 시작할까요? 위 패널에서 다시 눌러 본 뒤 아래 질문에 적용해 보세요.</p>
      <fieldset className="practice-transfer"><legend>좋아요 버튼 클릭 한 번에 기존 개수에 2를 더하고, 이어서 1을 더 누적하려면 어떻게 작성할까요?</legend><div className="transfer-options">{["setCount(count + 2); setCount(count + 1);", "setCount(n => n + 2); setCount(n => n + 1);"].map((text, index) => <label key={text}><input type="radio" name="state-transfer" checked={answer === index} onChange={() => setAnswer(index)} /><span>{text}</span></label>)}</div></fieldset>
      <div role="status" className="transfer-feedback">{answer !== null && <><p>{answer === 1 ? "원리와 연결했어요. 두 업데이터 함수가 대기열의 이전 계산 결과를 차례로 이어받아 총 3을 더합니다." : "두 값 모두 같은 스냅샷(count)을 기준으로 계산하므로 마지막 호출인 count + 1만 반영됩니다. 이전 결과를 이어받는 방법을 골라 보세요."}</p><button type="button" onClick={() => setAnswer(null)}>적용 질문 다시 풀기</button></>}</div>
      <a className="lesson-continue" href="#state-concept" onClick={goTo}>개념 다시 읽기 ↑</a>
    </section>}
  </>;
}

export function StatePractice({ sources }: { sources: PracticeSources }) {
  const [session, setSession] = useState(0);
  return <>
    <nav className="learning-journey lesson-journey" aria-label="실습 단계"><a href="#state-concept" onClick={goTo}>01 개념 이해</a><a href="#state-scenario" onClick={goTo}>02 상황과 예상</a><a href="#state-execution" onClick={goTo}>03 실행과 관찰</a></nav>
    <section id="state-concept" tabIndex={-1} className="lesson-concept"><p className="eyebrow">01 개념 이해</p><h2>setCount를 연속으로 호출하면 어떻게 처리될까요?</h2><div className="concept-teaching"><p>화면에 보이는 수량이 count라면, setCount는 React에 “다음 렌더링의 수량을 바꿔 주세요”라고 요청하는 함수입니다. 요청을 보냈다고 해서 지금 실행 중인 핸들러 함수 안의 count 변수까지 즉시 바뀌지는 않습니다.</p><p>setCount에 다음 숫자를 직접 전달할 수도 있고, “이전 결과에 1을 더해 주세요”라는 업데이터 함수를 전달할 수도 있습니다. 한 이벤트 안에서 세 번 연속 호출했을 때 두 방식의 결과를 비교해 보세요.</p></div><a href="#state-scenario" className="lesson-continue" onClick={goTo}>장바구니 상황에 적용하기 →</a></section>
    <section id="state-scenario" tabIndex={-1} className="lesson-scenario"><p className="eyebrow">02 상황과 예상</p><h2>상품 3개를 한 번에 담는 버튼</h2><p className="scenario-situation">장바구니에서 +3 버튼을 만들며 setCount를 세 번 호출했습니다. 값을 직접 전달하는 방법과 업데이터 함수를 전달하는 방법은 결과가 어떻게 다를까요?</p><dl className="scenario-controls"><div><dt>비교 조건</dt><dd>다음 수량 값을 직접 전달하기 vs 이전 결과에 1을 더하는 업데이터 함수 전달하기</dd></div><div><dt>고정 조건</dt><dd>초기 수량 0개, 클릭 한 번당 setCount 3회 호출 (두 장바구니는 서로 독립적)</dd></div><div><dt>확인할 지표</dt><dd>클릭 전후 수량과 변화량. 다음 클릭 결과를 먼저 예상해 보거나 바로 실행할 수 있습니다.</dd></div></dl><a href="#state-execution" className="lesson-continue" onClick={goTo}>실제 버튼으로 확인하기 →</a></section>
    <section id="state-execution" tabIndex={-1} className="practice-execution"><p className="eyebrow">03 실행과 관찰</p><h2>두 장바구니에 직접 담아 보세요</h2><p className="muted">각 패널을 한 번씩 실행한 뒤 한 번 더 눌러 보세요. 실행한 패널 아래에 코드 풀이 해설이 나타납니다.</p><PracticeSession key={session} sources={sources} /><div className="practice-reset"><button type="button" onClick={() => setSession(session + 1)}>모두 0으로 초기화</button><p className="muted">두 수량·실행 횟수·예상·관찰 결과·해설·적용 질문 답안을 모두 초기화합니다.</p></div></section>
  </>;
}
