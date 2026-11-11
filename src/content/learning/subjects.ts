import { lessons, lessonPath } from "./catalog";
import { practices } from "./practices";
import curriculumData from "./curriculum-data.json";

// Curriculum changes reading order without changing existing IDs or measurement contracts.
const baseSubjects = [
  { id: "html", title: "HTML", lessonIds: [], practiceIds: [] },
  { id: "css", title: "CSS", lessonIds: [], practiceIds: [] },
  { id: "javascript", title: "JavaScript", lessonIds: ["microtasks", "main-thread", "web-workers", "worker-transfer"], practiceIds: ["ticketing-requests"] },
  { id: "typescript", title: "TypeScript", lessonIds: [], practiceIds: [] },
  { id: "react", title: "React", lessonIds: [], practiceIds: ["react-state"] },
  { id: "nextjs", title: "Next.js", lessonIds: [], practiceIds: [] },
  { id: "network", title: "네트워크", lessonIds: [], practiceIds: [] },
  { id: "browser", title: "브라우저", lessonIds: [], practiceIds: [] },
  { id: "engineering", title: "프론트엔드 설계", lessonIds: [], practiceIds: [] },
  { id: "operating-systems", title: "운영체제", lessonIds: [], practiceIds: [] },
  { id: "algorithms", title: "알고리즘 · 자료구조", lessonIds: [], practiceIds: [] },
];
const readingPaths = curriculumData as Record<string, { stages: { conceptIds: string[] }[] }>;
export const subjects = baseSubjects.map(subject => ({ ...subject, conceptIds: readingPaths[subject.id].stages.flatMap(stage => stage.conceptIds) }));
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
