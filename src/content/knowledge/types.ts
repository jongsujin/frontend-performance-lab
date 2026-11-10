export interface KnowledgeCategory { id: string; title: string; description: string }
export interface Reference { title: string; url: string }
export interface KnowledgeQuestion {
  id: string; sourceNumber: number; categoryId: string; title: string;
  kind: "concept" | "experience" | "exercise";
  answer: string; reasoning: string[]; pitfall: string; conceptIds: string[];
  sourceRefs: string[]; duplicateOf?: string;
}
export interface ConceptNote {
  id: string; categoryId: string; title: string; summary: string; why: string;
  explanation: string[]; example: { language: string; code: string; explanation: string };
  selfCheck?: { hint: string; keyPoints: string[]; exampleAnswer: string };
  pitfalls: string[]; checkQuestion: string; relatedConceptIds: string[]; references: Reference[];
}
export interface ScenarioOption {
  id: string; label: string; consequence: string; reason: string; tradeoff: string; recommended: boolean;
}
export interface ScenarioDecision {
  id: string; title: string; prompt: string; context: string; conceptIds: string[]; options: ScenarioOption[];
}
export interface ExperimentLink { href: string; label: string; reason: string }
export interface StudyScenario {
  id: string; title: string; summary: string; role: string; context: string;
  constraints: string[]; conceptIds: string[]; decisions: ScenarioDecision[];
  debrief: string[]; experimentLinks: ExperimentLink[]; references: Reference[];
}
