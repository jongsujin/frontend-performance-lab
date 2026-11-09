#!/usr/bin/env python3
"""Independent verifier: Python stdlib only; never imports application statistics."""
import csv
import gzip
import hashlib
import json
import math
from pathlib import Path
import statistics
import sys

root = Path(sys.argv[1])
manifest = json.loads((root / "manifest.json").read_text())
assert manifest.get("completedAt"), "Collection did not complete; preserve this attempt."
assert len(manifest["runs"]) == 4
report = {"baselineId": manifest["baselineId"], "sourceCommit": manifest["sourceCommit"], "runs": []}
for entry in manifest["runs"]:
    name = entry["name"]
    record = json.loads((root / f"{name}.json").read_text())
    assert record["status"] == "completed"
    assert record["buildCommit"]["value"] == manifest["sourceCommit"]
    assert record["experimentVersion"] == manifest["experimentVersion"]
    assert record["conditions"]["dataset"]["seed"] == 42
    assert len(record["samples"]) == 44
    assert [s["sequence"] for s in record["samples"]] == list(range(44))
    assert len({s["sampleId"] for s in record["samples"]}) == 44
    assert all(s["status"] == "completed" and s["resultMatches"] and not s["contaminationReasons"] for s in record["samples"])
    rows = list(csv.DictReader((root / f"{name}.csv").open(newline="")))
    assert len(rows) == 44
    for sample, row in zip(record["samples"], rows):
        assert row["sample_id"] == sample["sampleId"] and row["run_id"] == record["runId"]
        assert row["build_commit"] == manifest["sourceCommit"]
        assert row["included"] == str(sample["phase"] == "measurement").lower()
        for metric in ("restore", "compute", "completion", "validation", "render"):
            original = sample["timings"][metric]
            assert row[f"{metric}_status"] == original["status"]
            assert row[f"{metric}_reason"] == (original["reason"] or "")
            if original["value"] is None:
                assert row[f"{metric}_ms"] == ""
            else:
                assert math.isclose(float(row[f"{metric}_ms"]), original["value"], rel_tol=0, abs_tol=1e-9)
    summaries = []
    for target in record["conditions"]["targets"]:
        matched = [s for s in record["samples"] if all(s[k] == target[k] for k in ("strategy", "workerMode"))]
        valid = [s for s in matched if s["phase"] == "measurement"]
        assert len(valid) == 10 and sum(s["phase"] == "warmup" for s in matched) == 1
        stored = next(s for s in record["summary"] if all(s[k] == target[k] for k in ("strategy", "workerMode")))
        assert stored["validSampleCount"] == 10 and stored["excludedSampleCount"] == 0
        verified = dict(target)
        for field in ("compute", "completion", "render"):
            values = [s["timings"][field]["value"] for s in valid if s["timings"][field]["status"] == "collected"]
            summary = stored[f"{field}Ms"]
            if not values:
                assert summary["value"] is None
                verified[field] = None
            else:
                expected = {"count": len(values), "median": statistics.median(values), "min": min(values), "max": max(values)}
                assert summary["status"] == "collected"
                for key, value in expected.items():
                    assert math.isclose(summary["value"][key], value, rel_tol=0, abs_tol=1e-9)
                verified[field] = expected
        verified["longTaskCounts"] = [s["longTasks"]["value"]["count"] if s["longTasks"]["status"] == "collected" else None for s in valid]
        summaries.append(verified)
    report["runs"].append({"name": name, "count": entry["count"], "traced": entry["traced"], "summaries": summaries})
    print(f"Verified {name}: 44 CSV/JSON samples; 40 valid measurements; independent statistics match")

trace = json.loads(gzip.decompress((root / "trace-1000000.chrome.json.gz").read_bytes()))["traceEvents"]
record = json.loads((root / "trace-1000000.json").read_text())
measures = {}
for event in trace:
    if event["name"].startswith(f"fpl/{record['runId']}/") and event["ph"] in ("b", "e"):
        measures.setdefault(event["name"], {})[event["ph"]] = event
for sample in record["samples"]:
    value = measures[f"fpl/{record['runId']}/{sample['sampleId']}/completion"]
    start, end = value["b"], value["e"]
    assert abs((end["ts"] - start["ts"]) / 1000 - sample["timings"]["completion"]["value"]) < .1
    tasks = [e for e in trace if e["name"] == "ThreadControllerImpl::RunTask" and e["pid"] == start["pid"] and e["tid"] == start["tid"] and e["ts"] < end["ts"] and e["ts"] + e.get("dur", 0) > start["ts"]]
    observation = sample["longTasks"]
    if observation["status"] == "collected":
        assert observation["value"]["count"] <= len(tasks)
        assert observation["value"]["totalDurationMs"] <= sum(e.get("dur", 0) / 1000 for e in tasks) + len(tasks) * 2
print("Verified separate trace: 44 completion intervals and main-thread Long Task bounds")
report["traceVerified"] = True
(root / "verification.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
files = sorted(p for p in root.iterdir() if p.is_file() and p.name not in ("SHA256SUMS", "README.md"))
(root / "SHA256SUMS").write_text("".join(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.name}\n" for p in files))
print("Wrote verification.json and SHA256SUMS")
