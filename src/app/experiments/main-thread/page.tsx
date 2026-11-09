import { Suspense } from "react";
import type { Metadata } from "next";
import { Dashboard } from "../../../features/event-dashboard/Dashboard";
import { ExperimentSource } from "../../../features/code/ExperimentSource";

export const metadata: Metadata = { title: "데이터 탐색 | Frontend Performance Lab" };
export default function MainThreadPage() {
  return <main id="main"><Suspense fallback={<p role="status">실험 조건을 불러오는 중…</p>}><Dashboard><ExperimentSource /></Dashboard></Suspense></main>;
}
