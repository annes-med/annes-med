import { useEffect, useMemo, useRef, useState } from 'react';

import { tidy } from '../store/tidy';
import { listener, type ListenProblem } from './listener';
import { stopVoice } from './voice-player';

/** A shorter press is a tap by mistake. */
const SHORTEST = 600;
/** The last word is often still being said when the finger lifts. */
const TAIL = 300;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Trouble = 'short' | ListenProblem;
type Options = { /** Silence other sounds before listening. */ onQuiet: () => void; /** What was said, tidied. */ onText: (text: string) => void };

/** Writes what is said from `begin` until `end`, as a finger goes down and up. */
export function useHold(options: Options) {
  const latest = useRef(options);
  latest.current = options;
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [writing, setWriting] = useState(false);
  const [words, setWords] = useState('');
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [trace, setTrace] = useState('');
  const state = useRef<{ step: 'idle' | 'starting' | 'on' | 'ending'; held: boolean; since: number }>({ step: 'idle', held: false, since: 0 });

  const actions = useMemo(() => {
    const now = state.current;
    const drop = (why: Trouble | null) => {
      listener.cancel();
      now.step = 'idle';
      setStartedAt(null);
      setTrouble(why);
    };
    return {
      async begin() {
        if (now.step !== 'idle') return;
        now.step = 'starting';
        now.held = true;
        setTrouble(null);
        setWords('');
        setTrace('');
        stopVoice();
        latest.current.onQuiet();
        const problem = await listener.start(setWords).catch(() => 'missing' as const);
        if (problem) return drop(problem);
        // Lifted while the phone asked to allow the microphone
        if (!now.held) return drop('short');
        now.step = 'on';
        now.since = Date.now();
        setStartedAt(now.since);
      },
      async end(keep = true) {
        now.held = false;
        if (now.step !== 'on') return;
        if (!keep || Date.now() - now.since < SHORTEST) return drop(keep ? 'short' : null);
        now.step = 'ending';
        setStartedAt(null);
        setWriting(true);
        await wait(TAIL);
        const heard = await listener.stop();
        now.step = 'idle';
        setWriting(false);
        const text = tidy(heard.text);
        if (text) latest.current.onText(text);
        else {
          setTrace(heard.trace ?? '');
          setTrouble(heard.problem ?? 'empty');
        }
      },
      clear: () => setTrouble(null),
    };
  }, []);

  // Leaving the page ends the recording
  useEffect(() => () => void actions.end(false), [actions]);

  return { ...actions, level: listener.level, startedAt, writing, words, trouble, trace };
}

export type Hold = ReturnType<typeof useHold>;
