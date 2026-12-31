import { useRef, useState } from 'react';

import { saveKey, transcribe, useWritingOn, type Transcript } from './transcribe';
import type { Writing } from './writing-rules';

export const PROBLEMS = {
  key: 'المفتاح ما قبلوهش. الصق مفتاح جديد.',
  credit: 'رصيد ElevenLabs كمل. صوتك محفوظ.',
  network: 'ما قدرتش نكتب. شوف الأنترنت، صوتك محفوظ.',
  empty: 'ما سمعتش كلام في التسجيل.',
};
export type Problem = keyof typeof PROBLEMS;

/** Writes recordings down, and remembers the last one so it can be tried again. */
export function useWriting(kind: Writing) {
  const canWrite = useWritingOn();
  const [writing, setWriting] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [askKey, setAskKey] = useState(false);
  const last = useRef<{ id: string; onText: (text: string) => void } | null>(null);

  const run = async () => {
    const job = last.current;
    if (!job) return;
    setWriting(true);
    setProblem(null);
    const result: Transcript = await transcribe(job.id, kind);
    if (last.current !== job) return; // a newer recording took its place, or it was let go
    setWriting(false);
    if ('problem' in result) {
      setProblem(result.problem);
      setAskKey(result.problem === 'key');
    } else if (result.text) job.onText(result.text);
    else setProblem('empty');
  };

  return {
    writing,
    problem,
    /** There is no key yet, or it was refused. */
    askKey,
    write: (id: string, onText: (text: string) => void) => {
      last.current = { id, onText };
      setProblem(null);
      if (canWrite) run();
      else setAskKey(true);
    },
    again: run,
    giveKey: (key: string) => {
      saveKey(key);
      setAskKey(false);
      run();
    },
    clear: () => {
      last.current = null;
      setWriting(false);
      setProblem(null);
      setAskKey(false);
    },
  };
}
