import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getLesson, lessons } from "../../../content/learning/catalog";
import { Dashboard } from "../../../features/event-dashboard/Dashboard";
import { ExperimentSource } from "../../../features/code/ExperimentSource";

export const dynamicParams = false;
export function generateStaticParams() { return lessons.map(({ id }) => ({ lesson: id })); }
type Props = { params: Promise<{ lesson: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const lesson = getLesson((await params).lesson);
  return { title: `${lesson?.title ?? "학습 실험"} | Frontend Performance Lab` };
}
export default async function LessonPage({ params }: Props) {
  const lesson = getLesson((await params).lesson);
  if (!lesson) notFound();
  return <main id="main"><Suspense fallback={<p role="status">학습 실험을 불러오는 중…</p>}><Dashboard key={lesson.id} lesson={lesson}><ExperimentSource lesson={lesson} /></Dashboard></Suspense></main>;
}
