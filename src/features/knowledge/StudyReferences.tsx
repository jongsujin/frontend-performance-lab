import type { Reference } from "../../content/knowledge/types";

export function StudyReferences({ references }: { references: Reference[] }) {
  return <details className="study-references"><summary>공식 자료로 더 읽기</summary><ul>{references.map((reference) => <li key={reference.url}><a href={reference.url} target="_blank" rel="noreferrer">{reference.title} ↗</a></li>)}</ul></details>;
}
