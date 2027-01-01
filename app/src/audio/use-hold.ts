import { useEffect, useMemo, useRef, useState } from 'react';

import { listener, type Engine, type Heard, type ListenProblem, type Writing } from './listener';
import { useScribe } from './scribe';
import { stopVoice } from './voice-player';

/** A shorter press is a tap by mistake. */
const SHORTEST = 600;
/** The last word is often still being said when the finger lifts. */
const TAIL = 300;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Trouble = 'short' | ListenProblem;
type Options = { kind: Writing; /** Silence other sounds before listening. */ onQuiet: () => void; /** What was said, tidied. */ onText: (text: string) => void };

/** Writes what is said from `begin` until `end`, as a finger goes down and up. */
export function useHold(options: Options) {
  const scribe = useScribe(options.kind);
  const engine = useRef<Engine>(listener); // the one this recording began with
  const again = useRef<Heard['again']>(undefined);
  const choose = useRef(scribe);
  choose.current = scribe;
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
      engine.current.cancel();
      now.step = 'idle';
      setStartedAt(null);
      setTrouble(why);
    };
    const settle = (heard: Heard) => {
      now.step = 'idle';
      setWriting(false);
      again.current = heard.again;
      if (heard.text) return latest.current.onText(heard.text);
      setTrace(heard.trace ?? '');
      setTrouble(heard.problem ?? 'empty');
    };
    return {
      async begin() {
        if (now.step !== 'idle') return;
        now.step = 'starting';
        now.held = true;
        again.current = undefined;
        engine.current = choose.current ?? listener;
        setTrouble(null);
        setWords('');
        setTrace('');
        stopVoice();
        latest.current.onQuiet();
        const problem = await engine.current.start(setWords).catch(() => 'missing' as const);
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
        settle(await engine.current.stop().catch((): Heard => ({ text: '', problem: 'empty' })));
      },
      /** Tries the recording that could not be sent once more. */
      async retry() {
        if (now.step !== 'idle' || !again.current) return;
        now.step = 'ending';
        setTrouble(null);
        setWriting(true);
        settle(await again.current());
      },
      clear: () => setTrouble(null),
      level: () => engine.current.level(),
    };
  }, []);

  // Leaving the page ends the recording
  useEffect(() => () => void actions.end(false), [actions]);

  return { ...actions, canRetry: trouble === 'network' && !!again.current, startedAt, writing, words, trouble, trace };
}

export type Hold = ReturnType<typeof useHold>;
