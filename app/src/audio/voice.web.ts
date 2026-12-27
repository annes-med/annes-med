import { useEffect, useMemo, useRef } from 'react';

import type { RecorderApi } from './voice-types';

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

export function useRecorder(): RecorderApi {
  const live = useRef<MediaRecorder | null>(null);
  const close = () => live.current?.stream.getTracks().forEach((t) => t.stop());
  useEffect(() => close, []);

  return useMemo(
    () => ({
      async start() {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          live.current = new MediaRecorder(stream);
          live.current.start();
          return true;
        } catch {
          return false;
        }
      },
      async stop() {
        const recorder = live.current;
        if (!recorder) return null;
        const blob = await new Promise<Blob>((resolve) => {
          recorder.ondataavailable = (e) => resolve(e.data);
          recorder.stop();
        });
        close();
        live.current = null;
        if (!blob.size) return null;
        const id = Date.now().toString(36);
        await store('readwrite', (s) => s.put(blob, id));
        return id;
      },
    }),
    [],
  );
}

export async function voiceUri(id: string) {
  const blob = await store<Blob>('readonly', (s) => s.get(id));
  return URL.createObjectURL(blob);
}

export async function pruneVoices(keep: Set<string>) {
  for (const id of await store('readonly', (s) => s.getAllKeys())) {
    if (!keep.has(String(id))) await store('readwrite', (s) => s.delete(id));
  }
}
