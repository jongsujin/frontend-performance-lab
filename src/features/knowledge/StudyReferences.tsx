import type { Reference } from "../../content/knowledge/types";

export function StudyReferences({ references }: { references: Reference[] }) {
  if (!references.length) return null;
  return <section className="study-references reference-list" aria-label="공식 참고 자료"><h2>공식 참고 자료</h2><ul>{references.map((reference) => <li key={reference.url}><a href={reference.url} target="_blank" rel="noreferrer">{reference.title} ↗</a></li>)}</ul></section>;
}
