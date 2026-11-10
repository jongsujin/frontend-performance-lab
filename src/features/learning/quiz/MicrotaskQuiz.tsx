"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LearningHeader } from "../LearningHeader";
import { CodeWindow } from "../../code/CodeWindow";
import { microtaskExample } from "./microtask-example";
import { expectedOutput, quizChoices, quizSteps } from "./microtask-quiz";
import { ExecutionDiagram } from "./ExecutionDiagram";

export function MicrotaskQuiz({ source, children }: { source: string; children: ReactNode }) {
  const [choice, setChoice] = useState<number | null>(null);
  const [observed, setObserved] = useState<readonly string[] | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  const [checkAnswer, setCheckAnswer] = useState<boolean | null>(null);
  const [advanced, setAdvanced] = useState(false);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (observed) resultHeading.current?.focus(); }, [observed]);

  async function run() {
    if (choice === null || running) return;
    setRunning(true); setError("");
    try {
      const logs: string[] = [];
      microtaskExample((value) => logs.push(value));
      // This continuation is queued after the example's Promise reaction.
      await Promise.resolve();
      if (logs.join(",") !== expectedOutput.join(",")) throw new Error("예상한 예제 동작과 다른 출력이 수집됐습니다. 다시 실행해 주세요.");
      setStep(0); setObserved(logs);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "예제를 실행하지 못했습니다. 다시 시도해 주세요.");
    } finally { setRunning(false); }
  }

  function retry() {
    setChoice(null); setObserved(null); setStep(0); setCheckAnswer(null); setError("");
  }
  const current = quizSteps[step];
  return <div className="quiz-page">
    <LearningHeader />
    <nav className="breadcrumbs" aria-label="현재 위치"><Link href="/">CS 주제</Link><span>/</span><Link href="/topics/javascript-runtime">JavaScript 실행 모델</Link><span>/</span><span aria-current="page">이벤트 루프와 Microtask</span></nav>
    <section className="quiz-intro"><p className="eyebrow">이벤트 루프와 Microtask</p><h1>Promise 안의 코드는 언제 실행될까요?</h1><p className="lead">출력 순서를 예상하고, 직접 실행한 뒤 이유를 확인해 보세요.</p></section>

    <section className="quiz-concepts" aria-labelledby="quiz-concepts-title"><h2 id="quiz-concepts-title">문제를 읽기 전에</h2><dl>
      <div><dt>현재 코드</dt><dd>지금 실행 중인 함수의 코드입니다. 이 예제에서는 위에서 아래로 실행됩니다.</dd></div>
      <div><dt>Promise와 콜백</dt><dd>Promise는 작업의 완료 상태와 결과를 나타냅니다. 여기서 Promise.resolve()는 이미 완료된 상태이며, then에 전달하는 함수가 콜백입니다.</dd></div>
      <div><dt>Microtask</dt><dd>예약된 콜백을 처리하는 방식 중 하나입니다. 예약과 별도 스레드 실행은 다른 개념입니다.</dd></div>
    </dl></section>

    <section className="quiz-question" aria-labelledby="quiz-question-title"><p className="eyebrow">01 · 퀴즈</p><h2 id="quiz-question-title">어떤 순서로 출력될까요?</h2><p>아래 함수를 한 번 호출합니다. log는 출력값을 화면에 모으는 함수입니다. A, B, C의 순서를 예상해 보세요.</p>
      {!observed ? <>
        <CodeWindow filename="microtask-example.ts" source={source} />
        <fieldset className="quiz-choices" disabled={running}><legend>예상 출력 순서</legend>{quizChoices.map((item, index) => <label key={item.label}><input type="radio" name="quiz-order" checked={choice === index} onChange={() => setChoice(index)} />{item.label}</label>)}</fieldset>
        <div className="quiz-actions"><button className="primary-button" disabled={choice === null || running} onClick={run}>{running ? "실행 중…" : "실행하고 확인"}</button><span className="muted">{choice === null ? "먼저 예상 순서를 골라 주세요." : "정답을 몰라도 괜찮아요. 실행하고 확인해 보세요."}</span></div>
      </> : <div className="quiz-submitted"><span>내 예상: {choice !== null ? quizChoices[choice].label : "선택하지 않음"}</span><button onClick={retry}>다시 풀기</button></div>}
      {error && <p role="alert">{error}</p>}
    </section>

    {observed && <>
      <section className="quiz-answer" aria-labelledby="quiz-answer-title"><p className="eyebrow">02 · 실제 실행</p><h2 id="quiz-answer-title" tabIndex={-1} ref={resultHeading}>실제 출력은 이 순서예요</h2><p className="quiz-output" data-testid="quiz-observed-output">{observed.join(" → ")}</p><p className="muted">이 브라우저에서 위의 고정 예제 함수를 실행해 수집한 출력입니다.</p><p className="quiz-feedback" data-testid="quiz-feedback">{choice !== null && quizChoices[choice].reason}</p></section>
      <section className="quiz-replay" aria-labelledby="quiz-replay-title"><p className="eyebrow">03 · 해설</p><h2 id="quiz-replay-title">한 단계씩 따라가 볼까요?</h2><p className="muted">이전·다음 버튼으로 코드의 강조된 줄과 예약 상태, 출력을 함께 살펴보세요.</p>
        <div className="quiz-stage"><CodeWindow filename="microtask-example.ts" source={source} highlightedLines={current.lines} /><ExecutionDiagram step={current} output={observed.slice(0, current.outputCount)} /></div>
        <div className="quiz-step-controls"><button disabled={step === 0} onClick={() => setStep((value) => value - 1)}>이전 단계</button><span aria-label="현재 단계">{step + 1} / {quizSteps.length}</span><button disabled={step === quizSteps.length - 1} onClick={() => setStep((value) => value + 1)}>다음 단계</button></div>
        <div className="quiz-step-explanation" aria-live="polite"><h3>{current.title}</h3><p>{current.description}</p></div>
        <p className="quiz-takeaway"><strong>기억할 것</strong> then 안에 적었다고 먼저 실행되는 것은 아닙니다. 이 예제의 A와 C를 실행한 뒤, 예약된 콜백이 B를 출력합니다.</p>
      </section>
      <section className="quiz-check" aria-labelledby="quiz-check-title"><p className="eyebrow">04 · 이해 확인</p><h2 id="quiz-check-title">B 대신 아주 긴 계산을 넣는다면?</h2><p>Promise 콜백 안에서 많은 데이터를 정렬하면, 그 계산은 어디에서 실행될까요?</p><div className="quiz-actions"><button aria-pressed={checkAnswer === false} onClick={() => setCheckAnswer(false)}>다른 스레드로 자동 이동한다</button><button aria-pressed={checkAnswer === true} onClick={() => setCheckAnswer(true)}>같은 메인 스레드에서 실행된다</button></div>
        {checkAnswer !== null && <p className="quiz-feedback" data-testid="quiz-check-feedback" role="status">{checkAnswer ? "맞아요. " : "자동으로 이동하지는 않아요. "}예약 시점과 실행 위치는 다릅니다. 이 페이지의 Promise 콜백은 같은 메인 스레드에서 실행되므로 긴 계산 중에는 입력 처리가 기다릴 수 있습니다. 계산을 다른 실행 환경으로 옮기는 방법은 다음 주제의 Web Worker에서 다룹니다.</p>}
        <div className="quiz-reading"><a href="https://developer.mozilla.org/en-US/docs/Web/API/HTML_DOM_API/Microtask_guide" target="_blank" rel="noreferrer">MDN에서 개념 더 읽기 ↗</a><Link href="/learn/web-workers">다음 소주제 · Web Worker →</Link></div>
      </section>
    </>}

    <details className="quiz-advanced" onToggle={(event) => setAdvanced(event.currentTarget.open)}><summary>심화 · 대용량 비교 실험</summary><p className="muted">같은 개념을 큰 데이터로 확인하고 싶을 때 펼쳐 보세요. 정렬 시간과 입력 반응을 비교하는 기존 실험입니다. 접으면 진행 중인 심화 실험은 종료됩니다.</p>{advanced && children}</details>
  </div>;
}
