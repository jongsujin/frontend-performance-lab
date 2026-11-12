import categoryData from "./categories.json";
import jsTs from "./javascript-typescript.json";
import reactFrontend from "./react-frontend.json";
import systemsWeb from "./systems-web.json";
import supplemental from "./supplemental.json";
import foundations from "./foundations.json";
import scenarioData from "./scenarios.json";
import crossLinks from "./connections.json";
import experimentData from "./experiment-links.json";
import provenance from "./source.json";
import type { ConceptNote, ExperimentLink, KnowledgeCategory, KnowledgeQuestion, StudyScenario } from "./types";

interface ContentPack { questions: KnowledgeQuestion[]; concepts: ConceptNote[] }
const packs = [jsTs, reactFrontend, systemsWeb, supplemental, foundations] as unknown as ContentPack[];
export const categories = categoryData as KnowledgeCategory[];
const links = crossLinks as Record<string, string[]>;
export const concepts: ConceptNote[] = packs.flatMap((pack) => pack.concepts).map((concept) => ({ ...concept, relatedConceptIds: [...new Set([...concept.relatedConceptIds, ...(links[concept.id] ?? [])])] }));
export const questions = packs.flatMap((pack) => pack.questions).sort((a, b) => a.sourceNumber - b.sourceNumber);
export const scenarios = scenarioData as StudyScenario[];
export const scenarioGroups = [
  { id: "ticketing", title: "티켓팅", description: "비동기 요청 경쟁과 좌석 선택 상태 관리를 구분해 설계합니다.", scenarioIds: ["ticketing-requests", "seat-selection"] },
  { id: "chatbot", title: "챗봇", description: "스트리밍 청크 파싱, 대화 전환 시 구독 정리, 안전한 렌더링을 설계합니다.", scenarioIds: ["chatbot-stream"] },
  { id: "payment", title: "결제", description: "타임아웃 시 멱등성 재시도와 서버 기준 결제 확정 흐름을 다룹니다.", scenarioIds: ["booking-boundaries"] },
  { id: "dashboard", title: "대시보드", description: "메인 스레드 연산 비용과 DOM 렌더링 병목을 나누어 진단합니다.", scenarioIds: ["large-dashboard"] },
] as const;
export const source = provenance;
export const getConcept = (id: string) => concepts.find((concept) => concept.id === id);
export const getQuestion = (id: string) => questions.find((question) => question.id === id);
export const getScenario = (id: string) => scenarios.find((scenario) => scenario.id === id);
export const categoryTitle = (id: string) => categories.find((category) => category.id === id)?.title ?? id;
export const questionsForConcept = (id: string) => questions.filter((question) => question.conceptIds.includes(id));
export const scenariosForConcept = (id: string) => scenarios.filter((scenario) => scenario.conceptIds.includes(id));
export const experimentsForConcept = (id: string): ExperimentLink[] => (experimentData as Record<string, ExperimentLink[]>)[id] ?? [];

export function findQuestions(query: string, categoryId = "all"): KnowledgeQuestion[] {
  const needle = query.trim().toLowerCase();
  return questions.filter((question) => (categoryId === "all" || question.categoryId === categoryId) && `${question.id} ${question.sourceNumber} ${question.title} ${categoryTitle(question.categoryId)}`.toLowerCase().includes(needle));
}
