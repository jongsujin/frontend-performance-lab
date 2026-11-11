import { lessons, lessonPath } from "./catalog";
import { practices } from "./practices";

// Navigation only: source IDs, measurement contracts and content categories stay intact.
export const subjects = [
  { id: "html", title: "HTML", conceptIds: ["html-semantics", "html-script"], lessonIds: [], practiceIds: [] },
  { id: "css", title: "CSS", conceptIds: ["html-box", "html-cascade", "html-layout", "html-responsive", "html-animation", "html-style-tools"], lessonIds: [], practiceIds: [] },
  { id: "javascript", title: "JavaScript", conceptIds: ["js-values", "js-scope", "js-objects", "js-promises", "js-event-loop", "js-network", "js-events", "js-collections", "js-memory", "js-iteration"], lessonIds: ["microtasks", "main-thread", "web-workers", "worker-transfer"], practiceIds: ["ticketing-requests"] },
  { id: "typescript", title: "TypeScript", conceptIds: ["ts-modeling", "ts-generics", "ts-classes", "ts-config"], lessonIds: [], practiceIds: [] },
  { id: "react", title: "React", conceptIds: ["react-render-model", "react-component-hooks", "react-state-snapshot", "react-data-flow", "react-effects", "react-identity", "react-performance", "react-state-libraries"], lessonIds: [], practiceIds: ["react-state"] },
  { id: "nextjs", title: "Next.js", conceptIds: [], lessonIds: [], practiceIds: [] },
  { id: "network", title: "네트워크", conceptIds: ["net-http", "net-methods", "net-tls", "net-transport"], lessonIds: [], practiceIds: [] },
  { id: "browser", title: "브라우저", conceptIds: ["fe-browser-pipeline", "fe-storage-security", "fe-performance-observability"], lessonIds: [], practiceIds: [] },
  { id: "engineering", title: "프론트엔드 설계", conceptIds: ["fe-rendering-delivery", "fe-build-quality", "fe-api-boundaries", "fe-engineering-process", "fe-retry-idempotency", "fe-windowing"], lessonIds: [], practiceIds: [] },
  { id: "operating-systems", title: "운영체제", conceptIds: ["os-process", "os-memory", "os-sync", "os-paging"], lessonIds: [], practiceIds: [] },
  { id: "algorithms", title: "알고리즘 · 자료구조", conceptIds: ["algo-analysis", "algo-structures"], lessonIds: [], practiceIds: [] },
];
const legacySubjects: Record<string, string> = { "javascript-runtime": "javascript", parallelism: "javascript", rendering: "browser", memory: "browser" };
export const getSubject = (id: string) => subjects.find(s => s.id === (legacySubjects[id] ?? id));
export const subjectForConcept = (id: string) => subjects.find(s => s.conceptIds.includes(id));
export const subjectForLesson = (id: string) => subjects.find(s => s.lessonIds.includes(id));
export const topicRouteIds = [...new Set([...subjects.map(s => s.id), ...Object.keys(legacySubjects)])];
export function subjectActivities(subject: typeof subjects[number]) {
  return [
    ...subject.lessonIds.map(id => { const lesson = lessons.find(l => l.id === id)!; return { id, title: lesson.title, path: lessonPath(id), description: lesson.goal }; }),
    ...subject.practiceIds.map(id => { const practice = practices.find(p => p.id === id)!; return { id, title: practice.title, path: practice.path, description: practice.goal }; }),
  ];
}
