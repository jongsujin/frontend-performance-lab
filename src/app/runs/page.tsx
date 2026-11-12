import type { Metadata } from "next";
import { RunHistory } from "../../features/experiment-runner/RunHistory";
export const metadata: Metadata = { title: "측정 기록 | Fanta Lab" };
export default function RunsPage() { return <main id="main"><RunHistory /></main>; }
