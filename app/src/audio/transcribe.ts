import { fetch } from 'expo/fetch';
import { useSyncExternalStore } from 'react';

import { load, save } from '../store/storage';
import { isWeb } from '../theme';
import { voiceFile } from './voice';
import { RULES, type Writing } from './writing-rules';

// The user's own ElevenLabs key. It is typed in the app and stays on the phone, never in the code.
const KEY = 'scribe.v1';
let key = '';
const listeners = new Set<() => void>();
const set = (value: string) => {
  key = value;
  listeners.forEach((fn) => fn());
};
load<string>(KEY).then((saved) => saved && !key && set(saved));

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export function saveKey(value: string) {
  set(value.trim());
  save(KEY, key);
}

// A private link ending in #key=… saves the key in this browser. The part after # is never sent to
// the server, and it is taken out of the address straight away.
if (isWeb && typeof location !== 'undefined' && location.hash.startsWith('#key=')) {
  saveKey(decodeURIComponent(location.hash.slice(5)));
  history.replaceState(null, '', location.pathname + location.search);
}

export const useWritingOn = () => useSyncExternalStore(subscribe, () => key !== '');

export type Transcript = { text: string } | { problem: 'key' | 'credit' | 'network' };

/** Writes down what was meant, without the pauses and the repeats. */
export async function transcribe(id: string, kind: Writing): Promise<Transcript> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 45000);
  const ask = async (rules?: string) => {
    const form = new FormData();
    form.append('file', await voiceFile(id), id.includes('.') ? id : `${id}.webm`);
    form.append('model_id', 'scribe_v3');
    form.append('tag_audio_events', 'false');
    form.append('no_verbatim', 'true');
    form.append('numbers_format', 'digits');
    form.append('timestamps_granularity', 'none');
    if (rules) form.append('transcript_edit', rules);
    const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: { 'xi-api-key': key },
      body: form,
      signal: stop.signal,
    });
    return { response, body: await response.json() };
  };
  try {
    let { response, body } = await ask(RULES[kind]);
    // The tidying was refused: the plain words are better than none
    if (response.status === 400 || response.status === 422) ({ response, body } = await ask());
    if (response.ok) {
      const said = String(body.text ?? '').trim();
      const tidy = String(body.edited_transcript?.edited_text ?? '').trim();
      // Tidying makes it shorter. Much longer means something was added.
      return { text: said && tidy && tidy.length <= said.length * 1.5 + 30 ? tidy : said };
    }
    if (body?.detail?.status === 'quota_exceeded' || response.status === 402) return { problem: 'credit' };
    return { problem: response.status === 401 || response.status === 403 ? 'key' : 'network' };
  } catch {
    return { problem: 'network' };
  } finally {
    clearTimeout(timer);
  }
}
