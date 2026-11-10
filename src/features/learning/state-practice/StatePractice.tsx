"use client";

import { useState, type MouseEvent } from "react";
import { replaceThree, updateThree } from "./updates";

function goTo(event: MouseEvent<HTMLAnchorElement>) {
  const target = document.getElementById(event.currentTarget.hash.slice(1));
  if (target) { event.preventDefault(); target.focus(); target.scrollIntoView({ block: "start" }); }
}

function CounterPanel({ mode, onRun }: { mode: "replace" | "updater"; onRun: () => void }) {
  const [count, setCount] = useState(0);
  const [prediction, setPrediction] = useState("");
  const [observation, setObservation] = useState<{ before: number; prediction: string; attempt: number } | null>(null);
  const title = mode === "replace" ? "같은 스냅샷으로 값 전달" : "업데이터 함수 전달";
  function run() {
    // Capture the value from this committed render and the optional prediction.
    setObservation({ before: count, prediction, attempt: (observation?.attempt ?? 0) + 1 });
    if (mode === "replace") replaceThree(count, setCount);
    else updateThree(setCount);
    onRun();
  }
  return <section className="state-counter" aria-labelledby={`${mode}-title`} data-testid={`counter-${mode}`}>
    <h3 id={`${mode}-title`}>{title}</h3>
    <p className="muted">{mode === "replace" ? "setCount(count + 1)" : "setCount(n => n + 1)"} 세 번</p>
    <p className="state-count">현재 수량 <strong data-testid="count">{count}</strong><span>개</span></p>
    <label className="practice-prediction" htmlFor={`${mode}-prediction`}>다음 클릭 후 수량 예상 (선택)<input id={`${mode}-prediction`} type="number" min="0" step="1" value={prediction} onChange={(event) => setPrediction(event.target.value)} placeholder="비워 두고 실행해도 됩니다" /></label>
    <button type="button" onClick={run}>+3 시도 · {title}</button>
    <div role="status" aria-live="polite" aria-atomic="true" className="practice-observation">
      {observation ? <><p data-testid="observation">{observation.attempt}회 실행 · 이전 {observation.before}개 → 이후 {count}개 · 변화 +{count - observation.before}개</p><p>실행 당시 예상: {observation.prediction === "" ? "선택하지 않음" : `${observation.prediction}개`}{observation.prediction !== "" && (Number(observation.prediction) === count ? " · 관측과 같아요." : " · 관측과 달라요. 아래 원리와 비교해 보세요.")}</p></> : <p>아직 실행하지 않았습니다. 두 패널은 서로 독립적입니다.</p>}
    </div>
    {observation && <div className="practice-explanation" data-testid="explanation"><h4>이번 동작을 설명하면</h4>{mode === "replace" ? <p>이 클릭의 count는 {observation.before}로 고정되어 있습니다. 세 호출 모두 {observation.before + 1}로 바꿔 달라고 요청합니다. setter 호출이 현재 핸들러의 count를 바꾸지는 않습니다.</p> : <p>각 업데이터는 대기열의 이전 결과를 받아 1을 더합니다. {observation.before} → {observation.before + 1} → {observation.before + 2} → {observation.before + 3} 순서로 계산합니다. 업데이터는 순수 함수여야 합니다.</p>}<p>다음 클릭은 새 렌더의 현재 수량에서 시작합니다. 다시 눌러 확인하세요.</p></div>}
  </section>;
}

function PracticeSession() {
  const [hasRun, setHasRun] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);
  return <>
    <div className="state-counter-grid"><CounterPanel mode="replace" onRun={() => setHasRun(true)} /><CounterPanel mode="updater" onRun={() => setHasRun(true)} /></div>
    {hasRun && <section className="learning-interpretation" aria-labelledby="state-reflection"><h2 id="state-reflection">04 설명과 다른 상황에 적용하기</h2><p>위의 이전·이후 수량은 버튼 이벤트 전 상태와 React가 업데이트를 반영해 화면에 커밋한 상태입니다. 시간, 렌더 횟수, 성능 우열은 관찰하지 않습니다.</p><p>React는 이 이벤트 핸들러가 끝난 뒤 대기 중인 업데이트를 처리합니다. 서로 다른 클릭은 각각 처리하므로, 같은 버튼을 다시 누르면 새 스냅샷을 읽습니다.</p>
      <fieldset className="practice-transfer"><legend>좋아요 버튼에서 한 이벤트 안에 이전 개수에 2를 더하고, 이어서 1을 더하려면?</legend><div className="transfer-options">{["setCount(count + 2); setCount(count + 1);", "setCount(n => n + 2); setCount(n => n + 1);"].map((text, index) => <label key={text}><input type="radio" name="state-transfer" checked={answer === index} onChange={() => setAnswer(index)} /><span>{text}</span></label>)}</div></fieldset>
      <div role="status" className="transfer-feedback">{answer !== null && <><p>{answer === 1 ? "원리와 연결했어요. 두 업데이터가 대기열의 이전 결과를 이어 받아 총 3을 더합니다." : "두 값 모두 같은 스냅샷에서 계산됩니다. 마지막 값으로 바꾸는 요청이라 3이 누적되지 않습니다. 이전 결과를 이어 받을 방법을 골라 보세요."}</p><button type="button" onClick={() => setAnswer(null)}>적용 질문 다시 풀기</button></>}</div>
      <a className="lesson-continue" href="#state-concept" onClick={goTo}>개념 다시 읽기 ↑</a>
    </section>}
  </>;
}

export function StatePractice() {
  const [session, setSession] = useState(0);
  return <>
    <nav className="learning-journey lesson-journey" aria-label="실습 단계"><a href="#state-concept" onClick={goTo}>01 개념 이해</a><a href="#state-scenario" onClick={goTo}>02 상황과 예상</a><a href="#state-execution" onClick={goTo}>03 실행과 관찰</a></nav>
    <section id="state-concept" tabIndex={-1} className="lesson-concept"><p className="eyebrow">01 개념 이해</p><h2>상태는 렌더마다 받은 스냅샷입니다</h2><div className="concept-teaching"><p>React 컴포넌트가 렌더될 때 받는 상태 값은 그 렌더의 스냅샷입니다. 이벤트 핸들러도 그 값을 읽습니다. setter는 다음 렌더를 요청하며, 이미 실행 중인 핸들러의 상태 변수를 직접 바꾸지 않습니다.</p><p>같은 이벤트에서 여러 업데이트를 요청하면 React가 대기열에 모아 처리합니다. 값을 전달하면 그 값으로 교체를 요청하고, 업데이터 함수를 전달하면 대기열의 이전 결과로 다음 값을 계산합니다.</p></div><a href="#state-scenario" className="lesson-continue" onClick={goTo}>장바구니 상황에 적용하기 →</a></section>
    <section id="state-scenario" tabIndex={-1} className="lesson-scenario"><p className="eyebrow">02 상황과 예상</p><h2>상품 세 개를 한 번에 담는 버튼</h2><p className="scenario-situation">장바구니에서 +3 버튼을 만들며 수량을 1 늘리는 setter를 세 번 호출했습니다. 값 전달과 함수 전달은 같은 동작일까요?</p><dl className="scenario-controls"><div><dt>바꾸는 것</dt><dd>setter에 다음 값을 전달할지, 업데이터 함수를 전달할지</dd></div><div><dt>같게 두는 것</dt><dd>초기 수량 0, 클릭 한 번에 세 호출. 두 장바구니는 독립적입니다.</dd></div><div><dt>관찰할 것</dt><dd>각 클릭 이전·이후 수량과 변화량. 각 패널에서 다음 클릭 결과를 예상해도 되고, 바로 실행해도 됩니다.</dd></div></dl><a href="#state-execution" className="lesson-continue" onClick={goTo}>실제 버튼으로 확인하기 →</a></section>
    <section id="state-execution" tabIndex={-1} className="practice-execution"><p className="eyebrow">03 실행과 관찰</p><h2>두 장바구니에 직접 담아 보세요</h2><p className="muted">각 패널을 한 번씩 실행한 뒤 다시 눌러 보세요. 해설은 실행한 패널 아래에 나타납니다.</p><PracticeSession key={session} /><div className="practice-reset"><button type="button" onClick={() => setSession(session + 1)}>모두 0으로 초기화</button><p className="muted">두 수량·실행 횟수·예상·관찰·해설·적용 질문 답을 모두 지웁니다. 새로고침해도 처음부터 시작합니다.</p></div></section>
  </>;
}
