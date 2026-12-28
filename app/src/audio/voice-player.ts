import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { useCallback, useSyncExternalStore } from 'react';

import { hasVoice, voiceUri } from './voice';

// One recording plays at a time, wherever its button is.
let current: { id: string; player: AudioPlayer | null } | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((fn) => fn());
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export function stopVoice() {
  current?.player?.remove();
  current = null;
  changed();
}

// Brings a recording made on the other phone; set while the phones are linked
let bring: ((id: string) => Promise<void>) | null = null;
export const setBring = (fn: typeof bring) => void (bring = fn);

async function playVoice(id: string) {
  stopVoice();
  const mine = { id, player: null as AudioPlayer | null };
  current = mine;
  changed();
  try {
    if (!(await hasVoice(id))) await bring?.(id);
    const uri = await voiceUri(id);
    if (current !== mine) return;
    mine.player = createAudioPlayer({ uri });
    mine.player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish && current === mine) stopVoice();
    });
    mine.player.play();
  } catch (error) {
    console.warn('voice', error);
    if (current === mine) stopVoice();
  }
}

export function useVoice(id: string) {
  const playing = useSyncExternalStore(subscribe, () => current?.id === id);
  const toggle = useCallback(() => (current?.id === id ? stopVoice() : void playVoice(id)), [id]);
  return { playing, toggle };
}
