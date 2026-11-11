"""Validate curated JSON and export an inspectable, portable SQLite snapshot.

No network, Notion synchronization, external database service or runtime secrets.
"""
import argparse
from contextlib import closing
import hashlib
import json
import os
from pathlib import Path
import re
import sqlite3
import tempfile
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / "src/content/knowledge"
OUTPUT = ROOT / "public/data/cs-knowledge.sqlite"
PACKS = ("javascript-typescript", "react-frontend", "systems-web", "supplemental", "foundations")
EXPERIMENT_PATHS = {"/practice/react-state", "/practice/ticketing-requests", "/", "/experiments/main-thread", "/learn/main-thread", "/learn/microtasks", "/learn/web-workers", "/learn/worker-transfer"}


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def load_content(directory=CONTENT):
    packs = [read_json(directory / f"{name}.json") for name in PACKS]
    links = read_json(directory / "connections.json")
    concepts = [dict(note) for pack in packs for note in pack["concepts"]]
    for note in concepts:
        note["relatedConceptIds"] = list(dict.fromkeys(note["relatedConceptIds"] + links.get(note["id"], [])))
    unknown_keys = set(links) - {note["id"] for note in concepts}
    require(not unknown_keys, f"Unknown cross-link owners: {unknown_keys}")
    return {
        "source": read_json(directory / "source.json"),
        "categories": read_json(directory / "categories.json"),
        "questions": sorted([q for pack in packs for q in pack["questions"]], key=lambda q: q["sourceNumber"]),
        "concepts": concepts,
        "scenarios": read_json(directory / "scenarios.json"),
        "experiments": read_json(directory / "experiment-links.json"),
        "curriculum": read_json(directory.parent / "learning/curriculum-data.json"),
    }


def require(condition, message):
    if not condition:
        raise ValueError(message)


def valid_url(value):
    parsed = urlsplit(value)
    return parsed.scheme == "https" and bool(parsed.hostname)


def validate_content(data):
    categories, questions, concepts, scenarios = (data[key] for key in ("categories", "questions", "concepts", "scenarios"))
    category_ids = {item["id"] for item in categories}
    require(len(category_ids) == len(categories) == 8, "Expected eight distinct categories")
    question_ids, concept_ids, scenario_ids = ({item["id"] for item in items} for items in (questions, concepts, scenarios))
    for label, items, ids in (("question", questions, question_ids), ("concept", concepts, concept_ids), ("scenario", scenarios, scenario_ids)):
        require(len(items) == len(ids), f"Duplicate {label} IDs")
    expected = data["source"]["expectedQuestionCount"]
    require(expected == 197, "The imported source contains 197 numbered questions")
    require(sorted(q["sourceNumber"] for q in questions) == list(range(1, expected + 1)), "Missing or duplicate source question numbers")
    for question in questions:
        identity = question["id"]
        require(identity == f'q-{question["sourceNumber"]:03}', f"ID/number mismatch: {identity}")
        require(question["categoryId"] in category_ids, f"Unknown category: {identity}")
        require(question["kind"] in ("concept", "experience", "exercise"), f"Invalid question kind: {identity}")
        require(len(question["title"].strip()) > 5 and len(question["answer"].strip()) > 50, f"Incomplete question: {identity}")
        require(len(question["reasoning"]) >= 2 and question["pitfall"].strip(), f"Missing reasoning: {identity}")
        require(question["conceptIds"] and set(question["conceptIds"]) <= concept_ids, f"Unknown question concept: {identity}")
        require(question["sourceRefs"] or question["kind"] == "experience", f"Missing question references: {identity}")
        require(all(valid_url(url) for url in question["sourceRefs"]), f"Invalid question URL: {identity}")
        duplicate = question.get("duplicateOf")
        require(not duplicate or duplicate in question_ids and duplicate != identity, f"Invalid duplicateOf: {identity}")
    for note in concepts:
        identity = note["id"]
        require(re.fullmatch(r"[a-z][a-z0-9-]*", identity) is not None, f"Invalid concept ID: {identity}")
        require(note["categoryId"] in category_ids, f"Unknown concept category: {identity}")
        require(all(note[key].strip() for key in ("title", "summary", "why", "checkQuestion")), f"Incomplete concept: {identity}")
        require(len(note["explanation"]) >= 3 and all(text.strip() for text in note["explanation"]), f"Incomplete explanation: {identity}")
        require(all(note["example"][key].strip() for key in ("language", "code", "explanation")), f"Missing example: {identity}")
        if "selfCheck" in note:
            check = note["selfCheck"]
            require(isinstance(check, dict) and all(isinstance(check.get(key), str) and check[key].strip() for key in ("hint", "exampleAnswer")) and isinstance(check.get("keyPoints"), list) and len(check["keyPoints"]) >= 2 and all(isinstance(point, str) and point.strip() for point in check["keyPoints"]), f"Invalid self-check: {identity}")
        require(len(note["pitfalls"]) >= 2, f"Missing pitfalls: {identity}")
        require(set(note["relatedConceptIds"]) <= concept_ids and identity not in note["relatedConceptIds"], f"Invalid concept links: {identity}")
        require(note["references"] and all(valid_url(ref["url"]) and ref["title"].strip() for ref in note["references"]), f"Invalid concept references: {identity}")
    assigned = []
    known_activities = {"main-thread", "microtasks", "web-workers", "worker-transfer", "react-state", "ticketing-requests"}
    for subject, course in data["curriculum"].items():
        require(course["prerequisite"].strip() and course["readyWhen"].strip(), f"Missing curriculum guidance: {subject}")
        require([stage["id"] for stage in course["stages"]] == ["start", "basics", "principles", "application"], f"Invalid curriculum stages: {subject}")
        require(course["stages"][0]["conceptIds"], f"Missing curriculum entry: {subject}")
        for stage in course["stages"]:
            assigned.extend(stage["conceptIds"])
            require(set(stage["conceptIds"]) <= concept_ids, f"Unknown curriculum concept: {subject}")
            require(set(stage["activityIds"]) <= known_activities, f"Unknown curriculum activity: {subject}")
            require(set(stage["scenarioIds"]) <= scenario_ids, f"Unknown curriculum scenario: {subject}")
        challenge = course["challenge"]
        require(challenge["prompt"].strip() and len(challenge["criteria"]) >= 2, f"Missing curriculum challenge: {subject}")
    require(len(assigned) == len(set(assigned)) and set(assigned) == concept_ids, "Curriculum must cover each concept exactly once")
    decision_ids, choice_ids = set(), set()
    for scenario in scenarios:
        require(scenario["conceptIds"] and set(scenario["conceptIds"]) <= concept_ids, f'Unknown scenario concept: {scenario["id"]}')
        require(scenario["decisions"] and scenario["constraints"] and scenario["debrief"], f'Incomplete scenario: {scenario["id"]}')
        require(all(valid_url(ref["url"]) for ref in scenario["references"]), "Invalid scenario reference")
        for decision in scenario["decisions"]:
            require(decision["id"] not in decision_ids, f'Duplicate decision: {decision["id"]}')
            decision_ids.add(decision["id"])
            require(decision["conceptIds"] and set(decision["conceptIds"]) <= set(scenario["conceptIds"]), f'Invalid decision concepts: {decision["id"]}')
            require(len(decision["options"]) >= 2 and any(option["recommended"] for option in decision["options"]), f'No defensible choice: {decision["id"]}')
            for option in decision["options"]:
                require(option["id"] not in choice_ids, f'Duplicate choice: {option["id"]}')
                choice_ids.add(option["id"])
                require(isinstance(option["recommended"], bool), "Choice recommendation must be boolean")
                require(all(len(option[key].strip()) > 10 for key in ("label", "consequence", "reason", "tradeoff")), f'Incomplete choice: {option["id"]}')
        for experiment in scenario["experimentLinks"]:
            require(urlsplit(experiment["href"]).path in EXPERIMENT_PATHS and not urlsplit(experiment["href"]).netloc, "Unknown experiment path")
    for identity, experiments in data["experiments"].items():
        require(identity in concept_ids, f"Unknown experiment concept: {identity}")
        for experiment in experiments:
            require(urlsplit(experiment["href"]).path in EXPERIMENT_PATHS and not urlsplit(experiment["href"]).netloc, "Unknown experiment path")


def encoded(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def fingerprint(data):
    return hashlib.sha256(encoded(data).encode()).hexdigest()


def build_snapshot(data, output=OUTPUT):
    validate_content(data)
    output = Path(output)
    output.parent.mkdir(parents=True, exist_ok=True)
    descriptor, temporary = tempfile.mkstemp(prefix="cs-knowledge-", suffix=".sqlite", dir=output.parent)
    os.close(descriptor)
    try:
        with closing(sqlite3.connect(temporary)) as database, database:
            database.executescript((ROOT / "scripts/cs-schema.sql").read_text())
            for key, value in {"schemaVersion": "1", "contentSha256": fingerprint(data), "source": encoded(data["source"]), "curriculum": encoded(data["curriculum"]), "selfChecks": encoded({note["id"]: note["selfCheck"] for note in data["concepts"] if "selfCheck" in note})}.items():
                database.execute("INSERT INTO metadata VALUES (?,?)", (key, value))
            for index, category in enumerate(data["categories"]):
                database.execute("INSERT INTO categories VALUES (?,?,?,?)", (category["id"], category["title"], category["description"], index))
            references = {}
            for note in data["concepts"]:
                for reference in note["references"]:
                    references[reference["url"]] = reference["title"]
            for scenario in data["scenarios"]:
                for reference in scenario["references"]:
                    references[reference["url"]] = reference["title"]
            for question in data["questions"]:
                for url in question["sourceRefs"]:
                    references.setdefault(url, urlsplit(url).hostname)
            database.executemany("INSERT INTO sources VALUES (?,?)", sorted(references.items()))
            for note in data["concepts"]:
                example = note["example"]
                database.execute("INSERT INTO concepts VALUES (?,?,?,?,?,?,?,?,?,?,?)", (note["id"], note["categoryId"], note["title"], note["summary"], note["why"], encoded(note["explanation"]), example["language"], example["code"], example["explanation"], encoded(note["pitfalls"]), note["checkQuestion"]))
                database.executemany("INSERT INTO concept_sources VALUES (?,?)", [(note["id"], ref["url"]) for ref in {ref["url"]: ref for ref in note["references"]}.values()])
            for note in data["concepts"]:
                database.executemany("INSERT INTO concept_links VALUES (?,?)", [(note["id"], identity) for identity in dict.fromkeys(note["relatedConceptIds"])])
            for question in data["questions"]:
                database.execute("INSERT INTO questions VALUES (?,?,?,?,?,?,?,?,?)", (question["id"], question["sourceNumber"], question["categoryId"], question["title"], question["kind"], question["answer"], encoded(question["reasoning"]), question["pitfall"], question.get("duplicateOf")))
                database.executemany("INSERT INTO question_concepts VALUES (?,?)", [(question["id"], identity) for identity in dict.fromkeys(question["conceptIds"])])
                database.executemany("INSERT INTO question_sources VALUES (?,?)", [(question["id"], url) for url in dict.fromkeys(question["sourceRefs"])])
            for scenario in data["scenarios"]:
                database.execute("INSERT INTO scenarios VALUES (?,?,?,?,?,?,?)", (scenario["id"], scenario["title"], scenario["summary"], scenario["role"], scenario["context"], encoded(scenario["constraints"]), encoded(scenario["debrief"])))
                database.executemany("INSERT INTO scenario_concepts VALUES (?,?)", [(scenario["id"], identity) for identity in dict.fromkeys(scenario["conceptIds"])])
                database.executemany("INSERT INTO scenario_sources VALUES (?,?)", [(scenario["id"], ref["url"]) for ref in {ref["url"]: ref for ref in scenario["references"]}.values()])
                for position, decision in enumerate(scenario["decisions"]):
                    database.execute("INSERT INTO decisions VALUES (?,?,?,?,?,?)", (decision["id"], scenario["id"], position, decision["title"], decision["prompt"], decision["context"]))
                    database.executemany("INSERT INTO decision_concepts VALUES (?,?)", [(decision["id"], identity) for identity in dict.fromkeys(decision["conceptIds"])])
                    for index, option in enumerate(decision["options"]):
                        database.execute("INSERT INTO choices VALUES (?,?,?,?,?,?,?,?)", (option["id"], decision["id"], index, option["label"], option["consequence"], option["reason"], option["tradeoff"], int(option["recommended"])))
                for experiment in scenario["experimentLinks"]:
                    database.execute("INSERT INTO experiment_links(concept_id,scenario_id,href,label,reason) VALUES (NULL,?,?,?,?)", (scenario["id"], experiment["href"], experiment["label"], experiment["reason"]))
            for identity, experiments in data["experiments"].items():
                for experiment in experiments:
                    database.execute("INSERT INTO experiment_links(concept_id,scenario_id,href,label,reason) VALUES (?,NULL,?,?,?)", (identity, experiment["href"], experiment["label"], experiment["reason"]))
            require(not database.execute("PRAGMA foreign_key_check").fetchall(), "SQLite foreign-key failure")
        os.replace(temporary, output)
    finally:
        Path(temporary).unlink(missing_ok=True)


def check_snapshot(data, output=OUTPUT):
    validate_content(data)
    require(Path(output).is_file(), "Missing SQLite snapshot; run npm run content:build")
    with closing(sqlite3.connect(f"file:{Path(output).resolve()}?mode=ro", uri=True)) as database:
        require(database.execute("PRAGMA integrity_check").fetchone()[0] == "ok", "SQLite integrity failure")
        require(not database.execute("PRAGMA foreign_key_check").fetchall(), "SQLite foreign-key failure")
        require(database.execute("SELECT value FROM metadata WHERE key='contentSha256'").fetchone()[0] == fingerprint(data), "SQLite snapshot is stale; run npm run content:build")
        for table in ("categories", "questions", "concepts", "scenarios"):
            require(database.execute(f"SELECT count(*) FROM {table}").fetchone()[0] == len(data[table]), f"Count mismatch: {table}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--content-dir", type=Path, default=CONTENT)
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    try:
        content = load_content(args.content_dir)
        (check_snapshot if args.check else build_snapshot)(content, args.output)
        print(f'{"Validated" if args.check else "Built"}: {len(content["questions"])} questions, {len(content["concepts"])} concepts, {len(content["scenarios"])} scenarios')
    except (ValueError, KeyError, TypeError, sqlite3.Error, OSError) as cause:
        parser.exit(1, f"CS content validation failed: {cause}\n")
