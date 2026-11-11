"use client";

import Link from "next/link";
import { LearningAction } from "./LearningAction";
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
    <div className="scenario-position"><span>질문 {index + 1} / {scenario.decisions.length}</span><button onClick={() => { setAnswers({}); setIndex(0); }}>처음부터 다시 풀기</button></div>
    <h2 ref={heading} tabIndex={-1}>{decision.title}</h2><p className="scenario-context">{decision.context}</p><h3>{decision.prompt}</h3>
    <div className="scenario-options">{decision.options.map((option) => <button key={option.id} aria-pressed={selected?.id === option.id} onClick={() => setAnswers((current) => ({ ...current, [decision.id]: option.id }))}>{option.label}</button>)}</div>
    {selected && <section className="scenario-feedback" aria-label="선택의 결과와 해설" data-testid="scenario-feedback"><p className="eyebrow">{selected.recommended ? "이 요구사항에 적합한 선택" : "다시 점검해 볼 선택"}</p><h3>예상되는 결과</h3><p>{selected.consequence}</p><h3>판단 근거</h3><p>{selected.reason}</p><h3>트레이드오프와 고려할 점</h3><p>{selected.tradeoff}</p><div className="study-connections"><h3>관련 개념 노트</h3><div className="related-note-links">{decision.conceptIds.map((id) => <Link key={id} href={`/notes/${id}`}>{conceptTitles[id]} →</Link>)}</div></div></section>}
    <div className="quiz-step-controls"><button disabled={index === 0} onClick={() => setIndex((value) => value - 1)}>이전 질문</button><span>{index + 1} / {scenario.decisions.length}</span><button disabled={!selected || index === scenario.decisions.length - 1} onClick={() => setIndex((value) => value + 1)}>다음 질문</button></div>
    {selected && index === scenario.decisions.length - 1 && <section className="scenario-debrief"><h2>핵심 정리</h2>{scenario.debrief.map((text) => <p key={text}>{text}</p>)}<div className="study-connections"><h3>관련 실습으로 이어가기</h3><div className="learning-actions">{scenario.experimentLinks.map(experiment => <LearningAction key={experiment.href} href={experiment.href} kind="관련 실습" title={experiment.label} description={experiment.reason} />)}</div></div></section>}
  </section>;
}
