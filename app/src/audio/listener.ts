import { ExpoSpeechRecognitionModule as Speech, type ExpoSpeechRecognitionErrorCode, type ExpoSpeechRecognitionOptions } from 'expo-speech-recognition';

import { forget, load, save } from '../store/storage';
import { tidy } from '../store/tidy';
import { isWeb } from '../theme';

/** What the words are for. */
export type Writing = 'task' | 'note';
export type ListenProblem = 'refused' | 'missing' | 'network' | 'empty' | 'switched';
export type Heard = { text: string; problem?: ListenProblem; /** What the phone answered, to find a fault from a picture of the screen. */ trace?: string; /** Writes the same recording again. */ again?: () => Promise<Heard> };
export type Engine = {
  start: (onWords: (text: string) => void) => Promise<ListenProblem | null>;
  stop: () => Promise<Heard>;
  cancel: () => void;
  /** How loud the voice is right now, 0 to 1. */
  level: () => number;
};

const GOOGLE = 'com.google.android.googlequicksearchbox';
/** Wait this long for the last words after the finger lifts. */
const PATIENCE = 6000;
/** The recording ends by itself after a silence; it is started again this many times without a new word. */
const RESTARTS = 12;

type Way = Pick<ExpoSpeechRecognitionOptions, 'lang' | 'continuous' | 'androidRecognitionServicePackage'>;

/** Phones differ in what they allow, so the ways are tried in turn until one gives words. */
function ways(): Way[] {
  if (isWeb) return [{ lang: 'ar-DZ', continuous: true }];
  const google = Speech.getSpeechRecognitionServices().includes(GOOGLE) ? { androidRecognitionServicePackage: GOOGLE } : {};
  return [
    // As the keyboard's own microphone does: the service opens the microphone itself
    { lang: 'ar-DZ', continuous: false },
    { ...google, lang: 'ar-DZ', continuous: false },
    { lang: 'ar-EG', continuous: false },
    // The app opens the microphone and passes the sound on, which not every service can take
    { ...google, lang: 'ar-DZ', continuous: true },
  ];
}

const WAY = 'listen.v2';
let way = 0;
/** This way has given words on this phone. */
let proven = false;
let blanks = 0;
const remember = () => save(WAY, { way, proven });
load<{ way: number; proven: boolean }>(WAY).then((saved) => {
  if (saved) ({ way, proven } = saved);
});
const nextWay = () => {
  [way, proven, blanks] = [way + 1, false, 0];
  remember();
};

// The key of the service that wrote speech before
forget('scribe.v1');

const same = (text: string) => text.replace(/\s+/g, ' ').trim();

/** Some phones send a sentence again from its start, only longer: it takes the place of the shorter one. */
export function addPart(parts: string[], next: string): string[] {
  const part = same(next);
  if (!part) return parts;
  const last = parts.at(-1);
  if (last && (part === last || part.startsWith(`${last} `))) return [...parts.slice(0, -1), part];
  if (last?.startsWith(`${part} `)) return parts;
  const all = parts.join(' ');
  if (parts.length > 1 && part.startsWith(all)) return [part];
  return [...parts, part];
}

type Live = {
  parts: string[];
  /** Words that may still change. */
  maybe: string;
  held: boolean;
  tries: number;
  problem?: ListenProblem;
  trace: string[];
  onWords: (text: string) => void;
  finish?: (heard: Heard) => void;
};
let live: Live | null = null;
let level = 0;

const said = (l: Live) => addPart(l.parts, l.maybe).join(' ');

function run() {
  const all = ways();
  try {
    Speech.start({
      ...all[way % all.length],
      interimResults: true,
      maxAlternatives: 1,
      volumeChangeEventOptions: { enabled: true, intervalMillis: 90 },
    });
  } catch {
    finish('missing');
  }
}

function finish(problem?: ListenProblem) {
  const l = live;
  if (!l) return;
  if (problem) l.problem = problem;
  level = 0;
  l.held = false;
  // While the finger is still down the answer waits for it
  if (!l.finish) return;
  live = null;
  const text = said(l);
  if (text) {
    blanks = 0;
    if (!proven) {
      proven = true;
      remember();
    }
    return l.finish({ text: tidy(text) });
  }
  const trace = `${way + 1}: ${[...new Set(l.trace)].join(' ') || '-'}`;
  // It heard nothing: another way next time. One that worked before gets a second chance.
  if (!isWeb && !l.problem && (!proven || ++blanks > 1)) nextWay();
  l.finish({ text, problem: l.problem ?? 'empty', trace });
}

const OTHER_WAY = new Set<ExpoSpeechRecognitionErrorCode>(['language-not-supported', 'service-not-allowed', 'audio-capture', 'client', 'unknown']);

Speech.addListener('result', (event) => {
  const text = event.results[0]?.transcript ?? '';
  if (!live || !text) return;
  live.tries = 0;
  if (event.isFinal) {
    live.parts = addPart(live.parts, text);
    live.maybe = '';
  } else live.maybe = text;
  live.onWords(said(live));
});
Speech.addListener('start', () => void live?.trace.push('start'));
Speech.addListener('speechstart', () => void live?.trace.push('sound'));
Speech.addListener('volumechange', (event) => {
  level = Math.min(1, Math.max(0, event.value / 10));
});
Speech.addListener('error', (event) => {
  if (!live) return;
  live.trace.push(`${event.error}${'code' in event && event.code ? `/${event.code}` : ''}`);
  if (event.error === 'not-allowed') live.problem = 'refused';
  else if (event.error === 'network') live.problem = 'network';
  else if (OTHER_WAY.has(event.error)) {
    live.problem = 'missing';
    if (!isWeb && !said(live)) nextWay();
  } else if (!isWeb && !proven && live.tries > 0 && !said(live)) nextWay(); // two silences in a row, and it never worked here
});
// Always the last event, also after an error
Speech.addListener('end', () => {
  const l = live;
  if (!l) return;
  // What was heard so far is settled before listening goes on
  l.parts = addPart(l.parts, l.maybe);
  l.maybe = '';
  const over = l.problem === 'refused' || l.problem === 'network' || (isWeb && l.problem === 'missing');
  if (!l.held || over || l.tries >= RESTARTS) return finish();
  l.tries++;
  l.problem = undefined;
  setTimeout(() => (live === l && l.held ? run() : live === l && finish()), 80);
});

/** The phone's or the browser's own recognition. */
export const listener: Engine = {
  async start(onWords) {
    if (!Speech.isRecognitionAvailable()) return 'missing';
    if (!isWeb && !(await Speech.requestPermissionsAsync()).granted) return 'refused';
    live = { parts: [], maybe: '', held: true, tries: 0, trace: [], onWords };
    run();
    return null;
  },
  /** The words, once the last of them has arrived. */
  stop() {
    const l = live;
    if (!l) return Promise.resolve({ text: '', problem: 'empty' });
    return new Promise((resolve) => {
      const running = l.held;
      l.finish = resolve;
      if (!running) return finish();
      l.held = false;
      Speech.stop();
      setTimeout(() => {
        if (live !== l) return;
        finish();
        Speech.abort();
      }, PATIENCE);
    });
  },
  cancel() {
    if (!live) return;
    live = null;
    level = 0;
    Speech.abort();
  },
  level: () => level, // browsers do not say
};
