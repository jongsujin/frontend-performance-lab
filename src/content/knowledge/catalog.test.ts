import { describe, expect, it } from "vitest";
import { categories, concepts, questions, scenarios, findQuestions, getConcept } from "./catalog";

describe("curated CS knowledge graph", () => {
  it("preserves all source question numbers without dangling concept links", () => {
    expect(categories).toHaveLength(8);
    expect(questions.map((q) => q.sourceNumber).sort((a, b) => a - b)).toEqual(Array.from({ length: 197 }, (_, i) => i + 1));
    const known = new Set(concepts.map((note) => note.id));
    expect(known.size).toBe(concepts.length);
    for (const question of questions) {
      expect(question.conceptIds.length, question.id).toBeGreaterThan(0);
      expect(question.conceptIds.every((id) => known.has(id)), question.id).toBe(true);
      expect(question.answer.length, question.id).toBeGreaterThan(50);
    }
  });
  it("searches curated questions by wording, category and original number", () => {
    expect(findQuestions("Promise", "javascript").some((q) => q.sourceNumber === 7)).toBe(true);
    expect(findQuestions("197", "all").some((q) => q.id === "q-197")).toBe(true);
    expect(findQuestions("", "typescript").every((q) => q.categoryId === "typescript")).toBe(true);
  });
  it("has grounded decision explanations and valid concept/experiment destinations", () => {
    expect(scenarios.length).toBeGreaterThanOrEqual(4);
    for (const scenario of scenarios) for (const decision of scenario.decisions) {
      expect(decision.options.some((option) => option.recommended), decision.id).toBe(true);
      for (const id of decision.conceptIds) expect(getConcept(id), `${decision.id}: ${id}`).toBeDefined();
      for (const option of decision.options) {
        expect(option.consequence.length).toBeGreaterThan(20);
        expect(option.reason.length).toBeGreaterThan(20);
        expect(option.tradeoff.length).toBeGreaterThan(10);
      }
    }
  });
});
