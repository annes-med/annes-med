import { useEffect, useMemo, useRef } from 'react';

import { HERS } from '../who';
import { loudness, type Packed, type RecorderApi } from './voice-types';

// Browser preview: recordings stay in this browser's own database.
function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(HERS ? 'yawmi-hers' : 'yawmi', 1);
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
  const meter = useRef<{ context: AudioContext; analyser: AnalyserNode; data: Float32Array<ArrayBuffer> } | null>(null);
  const close = () => {
    live.current?.stream.getTracks().forEach((t) => t.stop());
    live.current = null;
    meter.current?.context.close();
    meter.current = null;
  };
  useEffect(() => close, []);

  return useMemo(
    () => ({
      async start() {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
          });
          live.current = new MediaRecorder(stream, { audioBitsPerSecond: 40000 });
          live.current.start();
          const context = new AudioContext();
          const analyser = context.createAnalyser();
          analyser.fftSize = 1024;
          context.createMediaStreamSource(stream).connect(analyser);
          meter.current = { context, analyser, data: new Float32Array(1024) };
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
        if (!blob.size) return null;
        const id = Date.now().toString(36);
        await store('readwrite', (s) => s.put(blob, id));
        return id;
      },
      async cancel() {
        close();
      },
      level() {
        if (!meter.current) return 0;
        const { analyser, data } = meter.current;
        analyser.getFloatTimeDomainData(data);
        const power = data.reduce((sum, v) => sum + v * v, 0) / data.length;
        return loudness(10 * Math.log10(power + 1e-12));
      },
    }),
    [],
  );
}

export const voiceFile = (id: string) => store<Blob>('readonly', (s) => s.get(id));

export const voiceUri = async (id: string) => URL.createObjectURL(await voiceFile(id));

export const hasVoice = async (id: string) => !!(await voiceFile(id));

export async function packVoice(id: string): Promise<Packed> {
  const blob = await voiceFile(id);
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  return { mime: blob.type || 'audio/webm', audio: url.slice(url.indexOf('base64,') + 7) };
}

export async function unpackVoice(id: string, { mime, audio }: Packed) {
  const blob = new Blob([Uint8Array.from(atob(audio), (c) => c.charCodeAt(0))], { type: mime });
  await store('readwrite', (s) => s.put(blob, id));
}

export async function pruneVoices(keep: Set<string>) {
  for (const id of await store('readonly', (s) => s.getAllKeys())) {
    if (!keep.has(String(id))) await store('readwrite', (s) => s.delete(id));
  }
}
