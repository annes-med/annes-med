import { useCallback, useEffect, useRef, useState } from 'react';

import { load, save } from '../store/storage';
import { engine } from './engine';
import type { Mix, SoundId } from './sounds';

const KEY = 'mixer.v1';
const FADE_MS = 60_000;
const HOUR = 3_600_000;

type Saved = { mix: Mix; minutes: number };

export function useMixer() {
  const [mix, setMix] = useState<Mix>({});
  const [playing, setPlaying] = useState(false);
  const [held, setHeld] = useState(false); // paused by a call or from the lock screen
  const [minutes, setMinutes] = useState(45); // 0 = no timer
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const loaded = useRef(false);

  useEffect(() => {
    load<Saved>(KEY).then((saved) => {
      if (saved) {
        setMix(saved.mix);
        setMinutes(saved.minutes);
      }
      loaded.current = true;
    });
  }, []);

  useEffect(() => {
    if (loaded.current) save(KEY, { mix, minutes });
  }, [mix, minutes]);

  // Fades out over the last minute, then stops. Runs on engine ticks, so it works with the screen off.
  useEffect(() => {
    const apply = () => {
      const left = endsAt === null ? Infinity : endsAt - Date.now();
      setNow(Date.now());
      if (left <= 0) {
        setPlaying(false);
        setHeld(false);
        setEndsAt(null);
        engine.sync(new Map());
        return;
      }
      const master = Math.min(1, left / FADE_MS);
      const on = playing ? (Object.entries(mix) as [SoundId, number][]) : [];
      // Squared, because loudness is heard roughly on a log scale
      engine.sync(new Map(on.map(([id, v]) => [id, v * v * master])));
    };
    engine.onTick = () => endsAt !== null && apply();
    engine.onHold = setHeld;
    apply();
  }, [mix, playing, endsAt]);

  useEffect(() => {
    if (!playing) return;
    engine.stayAwake(endsAt === null ? 12 * HOUR : endsAt - Date.now() + FADE_MS);
    return () => engine.letSleep();
  }, [playing, endsAt]);

  const startTimer = (m: number) => setEndsAt(m ? Date.now() + m * 60_000 : null);

  const play = useCallback(() => {
    engine.resume();
    setHeld(false);
    setPlaying(true);
    startTimer(minutes);
  }, [minutes]);

  const pause = useCallback(() => {
    setHeld(false);
    setPlaying(false);
    setEndsAt(null);
  }, []);

  const toggleSound = useCallback(
    (id: SoundId) => {
      const next = { ...mix };
      const adding = !(id in next);
      if (adding) next[id] = 0.6;
      else delete next[id];
      setMix(next);
      if (adding && (!playing || held)) play();
      if (Object.keys(next).length === 0) pause();
    },
    [mix, playing, held, play, pause],
  );

  const setVolume = useCallback((id: SoundId, v: number) => setMix((m) => ({ ...m, [id]: v })), []);

  const applyPreset = useCallback(
    (preset: Mix) => {
      setMix(preset);
      if (!playing || held) play();
    },
    [playing, held, play],
  );

  const chooseMinutes = useCallback(
    (m: number) => {
      setMinutes(m);
      if (playing) startTimer(m);
    },
    [playing],
  );

  const minutesLeft = endsAt === null ? null : Math.max(1, Math.ceil((endsAt - now) / 60_000));

  return { mix, playing: playing && !held, minutes, minutesLeft, toggleSound, setVolume, applyPreset, chooseMinutes, play, pause };
}

export type MixerApi = ReturnType<typeof useMixer>;
