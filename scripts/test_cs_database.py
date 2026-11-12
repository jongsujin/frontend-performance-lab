import copy
from contextlib import closing
import importlib.util
import json
from pathlib import Path
import sqlite3
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("cs_database", Path(__file__).with_name("build-cs-database.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class KnowledgeDatabaseTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.content = module.load_content()

    def test_snapshot_matches_questions_and_has_no_dangling_relations(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "knowledge.sqlite"
            module.build_snapshot(self.content, path)
            module.check_snapshot(self.content, path)
            with closing(sqlite3.connect(path)) as database:
                self.assertEqual(database.execute("SELECT count(*) FROM questions").fetchone()[0], 197)
                self.assertEqual(database.execute("PRAGMA foreign_key_check").fetchall(), [])
                last = next(q for q in self.content["questions"] if q["id"] == "q-197")
                self.assertEqual(database.execute("SELECT answer FROM questions WHERE id=?", (last["id"],)).fetchone()[0], last["answer"])

    def test_self_check_is_validated_and_exported(self):
        invalid = copy.deepcopy(self.content)
        note = next(note for note in invalid["concepts"] if note.get("selfCheck"))
        note["selfCheck"]["keyPoints"] = []
        with self.assertRaisesRegex(ValueError, "Invalid self-check"):
            module.validate_content(invalid)
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "knowledge.sqlite"
            module.build_snapshot(self.content, path)
            with closing(sqlite3.connect(path)) as database:
                checks = json.loads(database.execute("SELECT value FROM metadata WHERE key='selfChecks'").fetchone()[0])
                expected = {note["id"]: note["selfCheck"] for note in self.content["concepts"] if "selfCheck" in note}
                self.assertEqual(checks, expected)

    def test_curriculum_export_and_invalid_destinations(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "knowledge.sqlite"
            module.build_snapshot(self.content, path)
            with closing(sqlite3.connect(path)) as database:
                actual = json.loads(database.execute("SELECT value FROM metadata WHERE key='curriculum'").fetchone()[0])
                self.assertEqual(actual, self.content["curriculum"])
        invalid = copy.deepcopy(self.content)
        invalid["curriculum"]["javascript"]["stages"][0]["conceptIds"].append("missing-concept")
        with self.assertRaisesRegex(ValueError, "curriculum concept"):
            module.validate_content(invalid)
        invalid = copy.deepcopy(self.content)
        invalid["curriculum"]["javascript"]["stages"][3]["activityIds"].append("nonexistent-lab")
        with self.assertRaisesRegex(ValueError, "curriculum activity"):
            module.validate_content(invalid)

    def test_missing_source_question_is_rejected(self):
        data = copy.deepcopy(self.content)
        data["questions"].pop()
        with self.assertRaisesRegex(ValueError, "source question"):
            module.validate_content(data)

    def test_unknown_concept_is_rejected(self):
        data = copy.deepcopy(self.content)
        data["questions"][0]["conceptIds"] = ["missing-concept"]
        with self.assertRaisesRegex(ValueError, "question concept"):
            module.validate_content(data)

    def test_changed_content_invalidates_snapshot(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "knowledge.sqlite"
            module.build_snapshot(self.content, path)
            changed = copy.deepcopy(self.content)
            changed["questions"][0]["answer"] += " 추가 설명"
            with self.assertRaisesRegex(ValueError, "stale"):
                module.check_snapshot(changed, path)


if __name__ == "__main__":
    unittest.main()
