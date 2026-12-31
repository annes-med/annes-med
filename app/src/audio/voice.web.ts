// Browser preview: recordings stay in this browser's own database.
function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('yawmi', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('voices');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const request = run(open.result.transaction('voices', mode).objectStore('voices'));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    };
  });
}

export const voiceUri = async (id: string) => URL.createObjectURL(await store<Blob>('readonly', (s) => s.get(id)));

export async function pruneVoices(keep: Set<string>) {
  for (const id of await store('readonly', (s) => s.getAllKeys())) {
    if (!keep.has(String(id))) await store('readwrite', (s) => s.delete(id));
  }
}
