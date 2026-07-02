import type { SavedSession, SessionMeta } from "../types";
import { hasValue } from "../types";

const DB_NAME = "form-filler";
const DB_VERSION = 1;
const STORE = "sessions";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function putSession(session: SavedSession): Promise<void> {
  const db = await openDb();
  try {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(session);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function getSession(id: string): Promise<SavedSession | undefined> {
  const db = await openDb();
  try {
    const store = db.transaction(STORE, "readonly").objectStore(STORE);
    return await requestToPromise(store.get(id) as IDBRequest<SavedSession | undefined>);
  } finally {
    db.close();
  }
}

export async function deleteSession(id: string): Promise<void> {
  const db = await openDb();
  try {
    const store = db.transaction(STORE, "readwrite").objectStore(STORE);
    await requestToPromise(store.delete(id));
  } finally {
    db.close();
  }
}

export async function listSessions(): Promise<SessionMeta[]> {
  const db = await openDb();
  try {
    const store = db.transaction(STORE, "readonly").objectStore(STORE);
    const sessions = await requestToPromise(store.getAll() as IDBRequest<SavedSession[]>);
    return sessions
      .map((s): SessionMeta => ({
        id: s.id,
        name: s.name,
        updatedAt: s.updatedAt,
        pageCount: s.pageCount,
        extractedPages: s.extractedPages.length,
        inputCount: s.inputs.length,
        answeredCount: s.inputs.filter((input) => hasValue(s.values[input.id])).length,
      }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } finally {
    db.close();
  }
}
