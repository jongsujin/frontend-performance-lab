export interface ExperimentArticle {
  readonly title: string;
  readonly url: `https://${string}`;
  readonly publishedAt: string;
  readonly experimentVersion: string;
  readonly baselineId?: string;
}
export const mainThreadExperiment = {
  experimentId: "main-thread",
  experimentVersion: "1.2.0",
  title: "Promise로 감싸면 화면이 멈추지 않을까?",
  topics: ["Browser", "JavaScript", "Web Worker"],
  path: "/experiments/main-thread",
  articles: [] as readonly ExperimentArticle[],
} as const;
