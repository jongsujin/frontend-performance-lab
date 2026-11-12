import Link from "next/link";
import { LearningAction } from "../../../features/knowledge/LearningAction";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getConcept, getScenario, questionsForConcept } from "../../../content/knowledge/catalog";
import { getSubject, subjectActivities, subjects, topicRouteIds } from "../../../content/learning/subjects";
import { getCurriculum } from "../../../content/learning/curriculum";
import { LearningHeader } from "../../../features/learning/LearningHeader";

export const dynamicParams = false;
export function generateStaticParams() { return topicRouteIds.map(category => ({ category })); }
type Props = { params: Promise<{ category: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${getSubject((await params).category)?.title ?? "CS 주제"} | Frontend Performance Lab` };
}
export default async function CategoryPage({ params }: Props) {
  const subject = getSubject((await params).category);
  if (!subject) notFound();
  const curriculum = getCurriculum(subject.id)!;
  const activities = subjectActivities(subject);
  const next = subjects[subjects.indexOf(subject) + 1];
  const firstId = curriculum.stages.flatMap(stage => stage.conceptIds)[0];
  return <main id="main" className="curriculum-page"><LearningHeader />
    <nav className="breadcrumbs" aria-label="현재 위치"><Link href="/#categories-title">주제별 학습</Link><span>/</span><span aria-current="page">{subject.title}</span></nav>
    <section className="catalog-intro"><h1>{subject.title}</h1><p className="lead">처음 접하는 개념부터 원리와 설계 적용까지, 필요한 단계부터 시작하세요.</p><p className="muted">개념 노트 {subject.conceptIds.length}개 · 직접 실습 {activities.length}개</p><p className="curriculum-prerequisite"><strong>시작 전</strong> {curriculum.prerequisite}</p><Link className="home-cta" href={`/notes/${firstId}`}>처음부터 시작 →</Link></section>
    <nav className="curriculum-nav" aria-label="커리큘럼 단계">{curriculum.stages.map((stage, index) => <a href={`#${stage.id}`} key={stage.id}><span>0{index + 1}</span>{stage.title}</a>)}</nav>
    <p className="muted curriculum-skip">순서는 권장 경로입니다. 이미 아는 내용은 건너뛰어도 됩니다. {curriculum.readyWhen}</p>
    {curriculum.stages.map((stage, stageIndex) => {
      const body = <>
        <p className="curriculum-goal">{stage.goal}</p>
        {!!stage.conceptIds.length && <div className="subject-concept-list">{stage.conceptIds.map((id, index) => {
          const note = getConcept(id)!;
          const questions = questionsForConcept(id);
          return <article key={id}><span className="subject-index">{String(index + 1).padStart(2, "0")}</span><div><Link className="topic-note-link" href={`/notes/${id}`}><h3>{note.title} →</h3>{stage.id !== "principles" && <p>{note.summary}</p>}</Link>{!!questions.length && <span className="topic-question-count">관련 면접 질문 {questions.length}개</span>}</div></article>;
        })}</div>}
        {!!stage.activityIds.length && <section className="subject-activities" aria-label="소주제 목록"><h3>직접 실습</h3><div className="learning-actions">{stage.activityIds.map(id => {
          const activity = activities.find(activity => activity.id === id)!;
          return <LearningAction key={id} href={activity.path} kind="코드 실습" title={activity.title} description={activity.description} />;
        })}</div></section>}
        {!!stage.scenarioIds.length && <section className="curriculum-scenarios" aria-label="연결된 설계 상황"><h3>상황 판단</h3><div className="learning-actions">{stage.scenarioIds.map(id => { const scenario = getScenario(id)!; return <LearningAction key={id} href={`/scenarios/${id}`} kind="설계 상황" title={scenario.title} description={scenario.summary} />; })}</div></section>}
        {stage.id === "application" && <section className="curriculum-challenge"><h3>직접 해볼 과제</h3><p>{curriculum.challenge.prompt}</p><h4>확인할 기준</h4><ul>{curriculum.challenge.criteria.map(criterion => <li key={criterion}>{criterion}</li>)}</ul><p className="muted">과제는 직접 작성·확인하는 연습입니다. 자동 채점이나 완료 기록은 제공하지 않습니다.</p></section>}
      </>;
      return <section id={stage.id} className={`curriculum-stage${stage.id === "principles" ? " curriculum-principles" : ""}`} aria-labelledby={`stage-title-${stage.id}`} key={stage.id}><div className="curriculum-stage-heading"><p className="eyebrow">0{stageIndex + 1}</p><h2 id={`stage-title-${stage.id}`}>{stage.title}</h2></div>{body}</section>;
    })}
    <footer><Link href="/#categories-title">← 주제별 학습</Link>{next && <Link href={`/topics/${next.id}`}>{next.title} →</Link>}</footer>
  </main>;
}
