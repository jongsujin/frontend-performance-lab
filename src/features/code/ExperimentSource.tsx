import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CodeWindow } from "./CodeWindow";
import type { Lesson } from "../../content/learning/catalog";

// Read only these repository-owned files at build time. No URL or user input
// is used as a filesystem path; source cannot drift from the deployed build.
const files = [
  { path: "src/experiments/main-thread/sync.ts", source: readFileSync(join(process.cwd(), "src/experiments/main-thread/sync.ts"), "utf8"), strategy: "sync", title: "동기 처리" },
  { path: "src/experiments/main-thread/microtask.ts", source: readFileSync(join(process.cwd(), "src/experiments/main-thread/microtask.ts"), "utf8"), strategy: "microtask", title: "Promise Microtask" },
  { path: "src/experiments/main-thread/worker.ts", source: readFileSync(join(process.cwd(), "src/experiments/main-thread/worker.ts"), "utf8"), strategy: "worker", title: "Worker 생성과 메시지 전달" },
  { path: "src/workers/sort.worker.ts", source: readFileSync(join(process.cwd(), "src/workers/sort.worker.ts"), "utf8"), strategy: "worker", title: "Worker 내부 계산" },
  { path: "src/lib/dataset/operations.ts", source: readFileSync(join(process.cwd(), "src/lib/dataset/operations.ts"), "utf8"), strategy: "shared", title: "공통 필터·정렬·집계" },
] as const;

export function ExperimentSource({ lesson }: { lesson?: Lesson }) {
  const selected = files.filter((file) => !lesson || file.strategy === "shared" || lesson.targets.some((target) => target.strategy === file.strategy));
  return <details className="experiment-source">
    <summary>실제로 실행하는 코드 보기</summary>
    <p className="muted">이 배포에 사용된 소스 파일입니다. 위의 실험 실행 버튼은 이 구현을 사용합니다. 코드는 읽기·복사만 가능하며, 편집하거나 임의 코드를 실행하는 기능은 제공하지 않습니다.</p>
    {selected.map((file) => <details className="source-file" key={file.path}>
      <summary>{file.title}</summary>
      <p className="source-path">{file.path}</p>
      <CodeWindow filename={file.path.split("/").at(-1)!} source={file.source} />
    </details>)}
  </details>;
}
