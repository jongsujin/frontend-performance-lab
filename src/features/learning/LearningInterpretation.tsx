"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TransferCheck } from "./TransferCheck";
import { getLesson, lessonPath } from "../../content/learning/catalog";
import type { RunRecord } from "../../lib/runs/types";
import { contextMatchesLesson, readLessonRun, retryLessonHref } from "./interpretation";

export function LearningInterpretation({ record }: { record: RunRecord }) {
  const pathname = usePathname();
  const context = record.learningContext;
  if (!context) return null;
  const lesson = getLesson(context.lessonId);
  if (!lesson || !contextMatchesLesson(record, lesson)) return <aside className="learning-interpretation"><h3>이 기록의 학습 해설을 확인할 수 없습니다</h3><p>소주제·해설 버전 또는 비교 조건이 현재 학습 내용과 다릅니다. 측정값과 원본은 유지되며 최신 학습 내용은 CS 주제 목록에서 확인할 수 있습니다.</p><Link href="/">CS 주제 보기 →</Link></aside>;
  const reading = readLessonRun(record, lesson);
  const prediction = context.prediction === null ? null : lesson.predictions[context.prediction];
  const next = getLesson(lesson.nextLessonId)!;
  const nextCount = record.conditions.dataset.count === 10_000 ? 100_000 : 10_000;
  return <section className="learning-interpretation" aria-label="결과와 개념 해석" data-testid="learning-interpretation">
    <p className="eyebrow">04 · 설명과 재도전</p><h3 id={pathname === lessonPath(lesson.id) ? "lesson-reflection" : undefined} tabIndex={-1}>실험을 개념으로 연결해 봅시다</h3>
    <div className="reading-observations"><h4>이번 실행에서 관측한 것</h4>
      {reading.status === "ready" ? <>{reading.observations.map((text) => <p key={text}>{text}</p>)}{reading.partial && <p className="reading-caution">일부 표본이 제외됐습니다. 남은 유효 표본만으로 계산했으며 원본 표본에서 제외 사유를 확인할 수 있습니다.</p>}</> : <p className="reading-caution">{reading.status === "incomplete" ? "실험이 완료되지 않았습니다. 이번 실행으로 비교 결론을 내리지 말고 다시 실행해 주세요." : "각 비교 대상의 유효 표본이 충분하지 않아 이번 실행의 비교 관찰을 표시하지 않습니다. 원본의 미수집·오염 사유를 확인하고 다시 실행해 주세요."}</p>}
    </div>
    <div className="concept-explanation"><h4>수치를 이해하는 CS 원리</h4><ol className="concept-flow" aria-label="개념 흐름">{lesson.flow.map((step, index) => <li key={step}><span>{index + 1}</span>{step}</li>)}</ol><p>{lesson.explanation}</p><p className="takeaway"><strong>기억할 것</strong> {lesson.takeaway}</p></div>
    <div className="prediction-review"><h4>내 예상 돌아보기</h4><p>{prediction ? `실행 전 예상: ${prediction}` : "실행 전 예상은 선택하지 않았습니다."}</p><p><strong>개념상 답:</strong> {lesson.predictions[lesson.answer]}</p><p className="muted">위 답은 실행 원리에 대한 설명입니다. 처리 시간만으로 스레드나 이벤트 루프 구조를 증명한 것은 아닙니다.</p></div>
    <TransferCheck key={record.runId} lesson={lesson} />
    <div className="learning-next"><h4>조건을 바꿔 다시 생각해 보세요</h4><p>{pathname === lessonPath(lesson.id) ? <><a href="#lesson-concept">개념으로 돌아가기 ↑</a> · <a href="#lesson-experiment">현재 조건으로 다시 실행하기 ↑</a></> : <Link href={retryLessonHref(record, record.conditions.dataset.count)!}>같은 조건으로 학습 다시 시작 →</Link>}</p><p>데이터를 {nextCount === 10_000 ? "1만" : "10만"} 건으로 바꿔도 관찰이 같을까요? 작업이 짧으면 멈춤을 느끼기 어려울 수 있습니다.</p><Link className="retry-link" href={retryLessonHref(record, nextCount)!}>{nextCount === 10_000 ? "1만" : "10만"} 건으로 조건 바꾸기 →</Link><p className="next-question">{lesson.nextQuestion}</p><Link href={lessonPath(next.id)}>다음 소주제: {next.title} →</Link></div>
    <a className="concept-reference" href={lesson.reference.url} target="_blank" rel="noreferrer">개념 근거 읽기 · {lesson.reference.title} ↗</a>
  </section>;
}
