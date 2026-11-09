PRAGMA foreign_keys = ON;
CREATE TABLE metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE categories (id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL, position INTEGER NOT NULL);
CREATE TABLE concepts (
  id TEXT PRIMARY KEY, category_id TEXT NOT NULL REFERENCES categories(id), title TEXT NOT NULL,
  summary TEXT NOT NULL, why TEXT NOT NULL, explanation_json TEXT NOT NULL,
  example_language TEXT NOT NULL, example_code TEXT NOT NULL, example_explanation TEXT NOT NULL,
  pitfalls_json TEXT NOT NULL, check_question TEXT NOT NULL
);
CREATE TABLE questions (
  id TEXT PRIMARY KEY, source_number INTEGER NOT NULL UNIQUE,
  category_id TEXT NOT NULL REFERENCES categories(id), title TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('concept','experience','exercise')),
  answer TEXT NOT NULL, reasoning_json TEXT NOT NULL, pitfall TEXT NOT NULL,
  duplicate_of TEXT REFERENCES questions(id) DEFERRABLE INITIALLY DEFERRED
);
CREATE TABLE question_concepts (question_id TEXT REFERENCES questions(id), concept_id TEXT REFERENCES concepts(id), PRIMARY KEY(question_id,concept_id));
CREATE TABLE concept_links (concept_id TEXT REFERENCES concepts(id), related_id TEXT REFERENCES concepts(id), PRIMARY KEY(concept_id,related_id));
CREATE TABLE sources (url TEXT PRIMARY KEY, title TEXT NOT NULL);
CREATE TABLE question_sources (question_id TEXT REFERENCES questions(id), source_url TEXT REFERENCES sources(url), PRIMARY KEY(question_id,source_url));
CREATE TABLE concept_sources (concept_id TEXT REFERENCES concepts(id), source_url TEXT REFERENCES sources(url), PRIMARY KEY(concept_id,source_url));
CREATE TABLE scenarios (id TEXT PRIMARY KEY, title TEXT NOT NULL, summary TEXT NOT NULL, role TEXT NOT NULL, context TEXT NOT NULL, constraints_json TEXT NOT NULL, debrief_json TEXT NOT NULL);
CREATE TABLE scenario_concepts (scenario_id TEXT REFERENCES scenarios(id), concept_id TEXT REFERENCES concepts(id), PRIMARY KEY(scenario_id,concept_id));
CREATE TABLE scenario_sources (scenario_id TEXT REFERENCES scenarios(id), source_url TEXT REFERENCES sources(url), PRIMARY KEY(scenario_id,source_url));
CREATE TABLE decisions (id TEXT PRIMARY KEY, scenario_id TEXT NOT NULL REFERENCES scenarios(id), position INTEGER NOT NULL, title TEXT NOT NULL, prompt TEXT NOT NULL, context TEXT NOT NULL);
CREATE TABLE decision_concepts (decision_id TEXT REFERENCES decisions(id), concept_id TEXT REFERENCES concepts(id), PRIMARY KEY(decision_id,concept_id));
CREATE TABLE choices (id TEXT PRIMARY KEY, decision_id TEXT NOT NULL REFERENCES decisions(id), position INTEGER NOT NULL, label TEXT NOT NULL, consequence TEXT NOT NULL, reason TEXT NOT NULL, tradeoff TEXT NOT NULL, recommended INTEGER NOT NULL CHECK(recommended IN (0,1)));
CREATE TABLE experiment_links (id INTEGER PRIMARY KEY, concept_id TEXT REFERENCES concepts(id), scenario_id TEXT REFERENCES scenarios(id), href TEXT NOT NULL, label TEXT NOT NULL, reason TEXT NOT NULL, CHECK((concept_id IS NOT NULL) != (scenario_id IS NOT NULL)));
CREATE INDEX questions_category ON questions(category_id);
CREATE INDEX concepts_category ON concepts(category_id);
CREATE INDEX concepts_questions ON question_concepts(concept_id);
CREATE INDEX concepts_scenarios ON scenario_concepts(concept_id);
