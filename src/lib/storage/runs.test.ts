import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";
import { runFixture } from "../../test-fixtures/run";
import { RunRepository } from "./runs";
import { openDatabase, RUN_STORE } from "./database";

describe("IndexedDB run persistence", () => {
  it("round-trips versioned learning context while keeping old records readable", async () => {
    const repo = new RunRepository(new IDBFactory());
    await repo.save(runFixture());
    const learningContext = { lessonId: "microtasks", lessonVersion: "1.0.0", prediction: 1, events: ["must not persist"] };
    await repo.save({ ...runFixture(), runId: "lesson-run", learningContext });
    const entries = await repo.list();
    const entry = entries.find((e) => e.key === "lesson-run");
    expect(entry).toMatchObject({ kind: "known", record: { learningContext: { lessonId: "microtasks", lessonVersion: "1.0.0", prediction: 1 } } });
    expect(JSON.stringify(entry)).not.toContain("must not persist");
    expect(entries.find((e) => e.key === "test-run")).toMatchObject({ kind: "known" });
    await expect(repo.save({ ...runFixture(), learningContext: { ...learningContext, prediction: -1 } })).rejects.toThrow("형식");
  });
  it("commits projected records, lists in newest-first order and deletes individually/all", async () => {
    const factory = new IDBFactory(); const repo = new RunRepository(factory);
    const record = runFixture();
    await repo.save({ ...record, events: ["must not persist"] } as typeof record);
    await repo.save({ ...record, runId: "newer", createdAt: "2026-11-10T00:00:00.000Z" });
    const loaded = await repo.list();
    expect(loaded.map((value) => value.key)).toEqual(["newer", "test-run"]);
    expect(JSON.stringify(loaded)).not.toContain("must not persist");
    if (loaded[0].kind === "known") expect(loaded[0].record.summary[0].computeMs.value?.median).toBe(2);
    await repo.delete("newer"); expect(await repo.list()).toHaveLength(1);
    await repo.clear(); expect(await repo.list()).toEqual([]);
  });
  it("preserves future and invalid records without aggregating or overwriting", async () => {
    const factory = new IDBFactory(); const repo = new RunRepository(factory); const db = await openDatabase(factory);
    const raw = { schemaVersion: 99, runId: "test-run", future: { keep: true } };
    await new Promise<void>((resolve) => { const tx = db.transaction(RUN_STORE, "readwrite"); tx.objectStore(RUN_STORE).put(raw); tx.objectStore(RUN_STORE).put({ runId: "broken", schemaVersion: 1 }); tx.oncomplete = () => resolve(); }); db.close();
    const loaded = await repo.list();
    expect(loaded.find((value) => value.key === "test-run")).toMatchObject({ kind: "unsupported", raw });
    expect(loaded.find((value) => value.key === "broken")?.kind).toBe("invalid");
    await expect(repo.save(runFixture())).rejects.toThrow("덮어쓰지");
    expect((await repo.list()).find((value) => value.key === "test-run")).toMatchObject({ raw });
  });
  it("rejects quota failure without destroying existing records", async () => {
    const factory = new IDBFactory(); const repo = new RunRepository(factory);
    await repo.save(runFixture());
    const write = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => { throw new DOMException("quota exceeded", "QuotaExceededError"); });
    try { await expect(repo.save({ ...runFixture(), runId: "cannot-save" })).rejects.toMatchObject({ name: "QuotaExceededError" }); }
    finally { write.mockRestore(); }
    expect((await repo.list()).map((entry) => entry.key)).toEqual(["test-run"]);
  });
  it("does not reset a newer database and rejects unavailable storage or invalid records", async () => {
    const factory = new IDBFactory();
    await new Promise<void>((resolve) => { const request = factory.open("future-db", 2); request.onsuccess = () => { request.result.close(); resolve(); }; });
    await expect(openDatabase(factory, "future-db")).rejects.toThrow("초기화하지");
    await expect(openDatabase(undefined)).rejects.toThrow();
    await expect(new RunRepository(factory).save({ ...runFixture(), samples: [{}] } as never)).rejects.toThrow("형식");
  });
});
