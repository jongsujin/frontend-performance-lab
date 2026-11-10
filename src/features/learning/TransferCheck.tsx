"use client";

import { useId, useState } from "react";
import type { Lesson } from "../../content/learning/catalog";

/** Local practice only; this answer is not a measured result or part of RunRecord. */
export function TransferCheck({ lesson }: { lesson: Lesson }) {
  const group = useId();
  const [choice, setChoice] = useState<number | null>(null);
  return <section className="transfer-check" aria-label="다른 상황에 적용하기">
    <h4>내 말로 설명하고, 다른 상황에 적용하기</h4>
    <p>이번 입력 체험과 수치에서 확인한 것, 확인하지 못한 것을 한 문장씩 설명해 보세요. 아래 질문은 개념 연습이며 측정 결과의 채점이 아닙니다.</p>
    <fieldset><legend>{lesson.transfer.question}</legend><div className="transfer-options">{lesson.transfer.choices.map((item, index) => <label key={item.text}><input type="radio" name={group} checked={choice === index} onChange={() => setChoice(index)} />{item.text}</label>)}</div></fieldset>
    <div role="status" aria-live="polite" className="transfer-feedback">{choice !== null && <><strong>{choice === lesson.transfer.answer ? "원리와 연결했어요." : "다시 생각해 보세요."}</strong><p>{lesson.transfer.choices[choice].feedback}</p><button type="button" onClick={() => setChoice(null)}>적용 질문 다시 풀기</button></>}</div>
  </section>;
}
