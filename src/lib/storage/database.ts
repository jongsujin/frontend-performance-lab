export const DATABASE_NAME = "frontend-performance-lab";
export const DATABASE_VERSION = 1;
export const RUN_STORE = "runs";
export function openDatabase(factory: IDBFactory | undefined = globalThis.indexedDB, name = DATABASE_NAME): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!factory) { reject(new Error("이 브라우저에서 IndexedDB 저장소를 사용할 수 없습니다.")); return; }
    let settled = false;
    const fail = (error: Error) => { if (settled) return; settled = true; clearTimeout(timer); reject(error); };
    const timer = setTimeout(() => fail(new Error("저장소 연결 시간이 초과되었습니다. 다른 탭을 닫고 다시 시도해 주세요.")), 5000);
    let request: IDBOpenDBRequest;
    try { request = factory.open(name, DATABASE_VERSION); } catch (error) { fail(error as Error); return; }
    request.onupgradeneeded = () => {
      if (settled) { request.transaction?.abort(); return; }
      const db = request.result;
      if (!db.objectStoreNames.contains(RUN_STORE)) {
        const store = db.createObjectStore(RUN_STORE, { keyPath: "runId" });
        store.createIndex("createdAt", "createdAt");
      }
    };
    request.onerror = () => fail(new Error(request.error?.name === "VersionError" ? "더 새로운 저장소 버전입니다. 데이터를 초기화하지 않습니다. 최신 앱에서 열어 주세요." : "저장소에 연결하지 못했습니다."));
    request.onblocked = () => fail(new Error("다른 탭이 저장소 변경을 막고 있습니다. 다른 탭을 닫고 다시 시도해 주세요."));
    request.onsuccess = () => {
      const db = request.result;
      if (settled) { db.close(); return; }
      settled = true; clearTimeout(timer);
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

export async function transact<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore, result: (value: T) => void, fail: (error: Error) => void) => void, factory?: IDBFactory, name?: string): Promise<T> {
  const db = await openDatabase(factory, name);
  return new Promise<T>((resolve, reject) => {
    let result: T;
    let failure: Error | undefined;
    let transaction: IDBTransaction;
    try { transaction = db.transaction(RUN_STORE, mode); } catch (error) { db.close(); reject(error); return; }
    const timer = setTimeout(() => { failure = new Error("저장소 작업 시간이 초과되었습니다."); transaction.abort(); }, 5000);
    const close = () => { clearTimeout(timer); db.close(); };
    transaction.oncomplete = () => { close(); resolve(result); };
    transaction.onabort = () => { close(); reject(failure ?? transaction.error ?? new Error("저장소 작업이 중단되었습니다.")); };
    transaction.onerror = () => { failure ??= transaction.error ?? new Error("저장소 작업에 실패했습니다."); };
    try { work(transaction.objectStore(RUN_STORE), (value) => { result = value; }, (error) => { failure = error; transaction.abort(); }); }
    catch (error) { failure = error as Error; transaction.abort(); }
  });
}
