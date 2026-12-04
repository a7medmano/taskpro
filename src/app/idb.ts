/**
 * Tiny promise wrapper over IndexedDB (one database, one key-value store).
 * If IndexedDB is unavailable (private mode, old browser) it falls back to memory,
 * so the app keeps working for the session.
 */
const DB = 'taskpro';
const STORE = 'kv';
const mem = new Map<string, unknown>();
let dbp: Promise<IDBDatabase | null> | null = null;

function open(): Promise<IDBDatabase | null> {
  if (dbp) return dbp;
  dbp = new Promise(resolve => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
  return dbp;
}

function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  return open().then(db => new Promise<T | undefined>(resolve => {
    if (!db) return resolve(undefined);
    try {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => resolve(undefined);
    } catch { resolve(undefined); }
  }));
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
  const db = await open();
  if (!db) return mem.get(key) as T | undefined;
  return run<T>('readonly', s => s.get(key));
}
export async function idbSet(key: string, value: unknown): Promise<void> {
  const db = await open();
  if (!db) { mem.set(key, value); return; }
  await run('readwrite', s => s.put(value, key));
}
export async function idbDelete(key: string): Promise<void> {
  const db = await open();
  if (!db) { mem.delete(key); return; }
  await run('readwrite', s => s.delete(key));
}
/** Test helper: forget the cached connection. */
export function idbReset() { dbp = null; mem.clear(); }
