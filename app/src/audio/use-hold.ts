import { useEffect, useMemo, useRef, useState } from 'react';

import { useRecorder } from './voice';
import { stopVoice } from './voice-player';
import type { Voice } from './voice-types';

/** A shorter press is a tap by mistake. */
const SHORTEST = 600;
/** The last word is often still being said when the finger lifts. */
const TAIL = 250;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Trouble = 'short' | 'refused';
type Options = { /** Silence other sounds before recording. */ onQuiet: () => void; onVoice: (voice: Voice) => void };

/** Records from `begin` until `end`, as a finger goes down and up. */
export function useHold(options: Options) {
  const recorder = useRecorder();
  const latest = useRef(options);
  latest.current = options;
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const state = useRef<{ step: 'idle' | 'starting' | 'on' | 'ending'; held: boolean; since: number }>({ step: 'idle', held: false, since: 0 });

  const actions = useMemo(() => {
    const now = state.current;
    const drop = async (why: Trouble | null) => {
      now.step = 'ending';
      setStartedAt(null);
      await recorder.cancel().catch(() => {});
      now.step = 'idle';
      setTrouble(why);
    };
    return {
      async begin() {
        if (now.step !== 'idle') return;
        now.step = 'starting';
        now.held = true;
        setTrouble(null);
        stopVoice();
        latest.current.onQuiet();
        const ok = await recorder.start().catch(() => false);
        if (!ok) {
          now.step = 'idle';
          return setTrouble('refused');
        }
        // Lifted before the microphone was ready, or while the phone asked to allow it
        if (!now.held) return drop('short');
        now.step = 'on';
        now.since = Date.now();
        setStartedAt(now.since);
      },
      async end(keep = true) {
        now.held = false;
        if (now.step !== 'on') return;
        const length = Date.now() - now.since;
        if (!keep || length < SHORTEST) return drop(keep ? 'short' : null);
        now.step = 'ending';
        setStartedAt(null);
        await wait(TAIL);
        const id = await recorder.stop().catch(() => null);
        now.step = 'idle';
        if (id) latest.current.onVoice({ id, seconds: Math.max(1, Math.round(length / 1000)) });
      },
      clear: () => setTrouble(null),
    };
  }, [recorder]);

  // Leaving the page ends the recording
  useEffect(() => () => void actions.end(false), [actions]);

  return { ...actions, level: recorder.level, startedAt, trouble };
}

export type Hold = ReturnType<typeof useHold>;
