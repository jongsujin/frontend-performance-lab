"use client";

import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import type { StudyScenario } from "../../content/knowledge/types";

export function ScenarioRunner({ scenario, conceptTitles }: { scenario: StudyScenario; conceptTitles: Record<string, string> }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const decision = scenario.decisions[index];
  const selected = decision.options.find((option) => option.id === answers[decision.id]);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (index) heading.current?.focus(); }, [index]);
  return <section className="scenario-runner" aria-label="상황별 판단 연습">
    <div className="scenario-position"><span>장면 {index + 1} / {scenario.decisions.length}</span><button onClick={() => { setAnswers({}); setIndex(0); }}>처음부터 생각하기</button></div>
    <h2 ref={heading} tabIndex={-1}>{decision.title}</h2><p className="scenario-context">{decision.context}</p><h3>{decision.prompt}</h3>
    <div className="scenario-options">{decision.options.map((option) => <button key={option.id} aria-pressed={selected?.id === option.id} onClick={() => setAnswers((current) => ({ ...current, [decision.id]: option.id }))}>{option.label}</button>)}</div>
    {selected && <section className="scenario-feedback" aria-label="선택의 결과와 해설" data-testid="scenario-feedback"><p className="eyebrow">{selected.recommended ? "이 요구사항에 더 잘 맞는 선택" : "이 선택에서 살펴볼 점"}</p><h3>어떤 일이 생길까요?</h3><p>{selected.consequence}</p><h3>왜 그렇게 판단하나요?</h3><p>{selected.reason}</p><h3>함께 고려할 비용과 조건</h3><p>{selected.tradeoff}</p><div className="study-connections"><h3>이 장면에 연결된 개념</h3>{decision.conceptIds.map((id) => <Link key={id} href={`/notes/${id}`}>{conceptTitles[id]} →</Link>)}</div></section>}
    <div className="quiz-step-controls"><button disabled={index === 0} onClick={() => setIndex((value) => value - 1)}>이전 장면</button><span>{index + 1} / {scenario.decisions.length}</span><button disabled={!selected || index === scenario.decisions.length - 1} onClick={() => setIndex((value) => value + 1)}>다음 장면</button></div>
    {selected && index === scenario.decisions.length - 1 && <section className="scenario-debrief"><h2>선택들을 하나로 연결해 보세요</h2>{scenario.debrief.map((text) => <p key={text}>{text}</p>)}<div className="study-connections"><h3>코드와 측정으로 확인하기</h3>{scenario.experimentLinks.map((experiment) => <div key={experiment.href}><Link href={experiment.href}>{experiment.label} →</Link><p className="muted">{experiment.reason}</p></div>)}</div></section>}
  </section>;
}
