import type { RunRecord } from "../runs/types";
import { projectRunRecord } from "../runs/record";
import { transact } from "./database";
import { decodeStoredRun, isRunRecord, type StoredRun } from "./validate";

export class RunRepository {
  constructor(private factory?: IDBFactory, private databaseName?: string) {}
  save(record: RunRecord): Promise<void> {
    if (!isRunRecord(record)) return Promise.reject(new Error("저장할 실행 기록 형식이 올바르지 않습니다."));
    const projected = projectRunRecord(record);
    return transact<void>("readwrite", (store, result, fail) => {
      const existing = store.get(record.runId);
      existing.onsuccess = () => {
        try {
          if (existing.result && decodeStoredRun(record.runId, existing.result).kind !== "known") { fail(new Error("기존 미지원/손상 기록을 덮어쓰지 않습니다.")); return; }
          store.put(projected); result(undefined);
        } catch (error) { fail(error as Error); }
      };
    }, this.factory, this.databaseName);
  }
  list(): Promise<StoredRun[]> {
    return transact<StoredRun[]>("readonly", (store, result) => {
      const values: StoredRun[] = [];
      const cursor = store.openCursor();
      cursor.onsuccess = () => {
        if (cursor.result) { values.push(decodeStoredRun(cursor.result.key, cursor.result.value)); cursor.result.continue(); }
        else result(values.sort((a, b) => a.kind === "known" && b.kind === "known" ? b.record.createdAt.localeCompare(a.record.createdAt) : a.kind === b.kind ? 0 : a.kind === "known" ? 1 : -1));
      };
    }, this.factory, this.databaseName);
  }
  delete(key: IDBValidKey): Promise<void> {
    return transact<void>("readwrite", (store, result) => { store.delete(key); result(undefined); }, this.factory, this.databaseName);
  }
  clear(): Promise<void> {
    return transact<void>("readwrite", (store, result) => { store.clear(); result(undefined); }, this.factory, this.databaseName);
  }
}
