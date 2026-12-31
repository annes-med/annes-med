import { ExpoSpeechRecognitionModule as Speech, type ExpoSpeechRecognitionErrorCode, type ExpoSpeechRecognitionOptions } from 'expo-speech-recognition';

import { forget, load, save } from '../store/storage';
import { isWeb } from '../theme';

export type ListenProblem = 'refused' | 'missing' | 'network' | 'empty';
export type Heard = { text: string; problem?: ListenProblem };

const GOOGLE = 'com.google.android.googlequicksearchbox';
/** Wait this long for the last words after the finger lifts. */
const PATIENCE = 6000;
/** The recording ends by itself after a silence; it is started again this many times without a new word. */
const RESTARTS = 12;

type Way = Pick<ExpoSpeechRecognitionOptions, 'lang' | 'continuous' | 'androidRecognitionServicePackage' | 'androidIntentOptions'>;

/** Phones differ in what they allow, so the ways are tried in turn until one gives words. */
function ways(): Way[] {
  if (isWeb) return [{ lang: 'ar-DZ', continuous: true }];
  const google = Speech.getSpeechRecognitionServices().includes(GOOGLE) ? { androidRecognitionServicePackage: GOOGLE } : {};
  const long = Speech.supportsRecording(); // Android 13 and later can listen through the pauses
  const patient = { EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 60000, EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 60000 };
  return [
    ...(long ? [{ ...google, lang: 'ar-DZ', continuous: true }] : []),
    { ...google, lang: 'ar-DZ', continuous: false, androidIntentOptions: patient },
    { lang: 'ar-DZ', continuous: long },
    { lang: 'ar-EG', continuous: false, androidIntentOptions: patient },
  ];
}

const WAY = 'listen.v1';
let way = 0;
let proven = false;
load<number>(WAY).then((saved) => {
  if (typeof saved === 'number') [way, proven] = [saved, true];
});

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
      androidAudioFocus: true,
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
    if (!proven) save(WAY, way);
    proven = true;
  } else if (!l.problem && !proven) way++; // it heard nothing: another way next time
  l.finish(text ? { text } : { text, problem: l.problem ?? 'empty' });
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
Speech.addListener('volumechange', (event) => {
  level = Math.min(1, Math.max(0, event.value / 10));
});
Speech.addListener('error', (event) => {
  if (!live) return;
  if (event.error === 'not-allowed') live.problem = 'refused';
  else if (event.error === 'network') live.problem = 'network';
  else if (OTHER_WAY.has(event.error)) {
    live.problem = 'missing';
    if (!isWeb && !said(live)) [way, proven] = [way + 1, false];
  }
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

export const listener = {
  async start(onWords: (text: string) => void): Promise<ListenProblem | null> {
    if (!Speech.isRecognitionAvailable()) return 'missing';
    if (!isWeb && !(await Speech.requestPermissionsAsync()).granted) return 'refused';
    live = { parts: [], maybe: '', held: true, tries: 0, onWords };
    run();
    return null;
  },
  /** The words, once the last of them has arrived. */
  stop(): Promise<Heard> {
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
  /** How loud the voice is right now, 0 to 1. Browsers do not say. */
  level: () => level,
};
