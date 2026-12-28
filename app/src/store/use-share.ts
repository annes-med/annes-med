import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { AppState } from 'react-native';

import { hasVoice, packVoice, unpackVoice } from '../audio/voice';
import { setBring } from '../audio/voice-player';
import { ME } from '../who';
import { getVoice, homeCode, listen, pull, push, sendVoice } from './cloud';
import { changesToSend, isShared, receive, type Snap } from './share-merge';
import { load, save } from './storage';
import type { Task } from './use-tasks';

/** `voices`: recordings already on both sides. */
type Saved = { code: string; since: number; snap: Snap; voices?: string[] };
const KEY = 'share.v1';
// The live line normally tells us at once; this catches what it misses
const CHECK_EVERY = 15000;

/** Sends our new recordings and brings the other phone's. The tasks go first. True when something was sent. */
async function moveVoices(s: Saved, tasks: Task[]) {
  const ids = tasks.flatMap((t) => (t.voice && isShared(t, ME) ? [t.voice.id] : []));
  const both = new Set((s.voices ?? []).filter((id) => ids.includes(id)));
  let sent = false;
  for (const id of ids) {
    if (both.has(id)) continue;
    if (await hasVoice(id)) {
      await sendVoice(s.code, id, await packVoice(id));
      sent = true;
    } else {
      const packed = await getVoice(s.code, id);
      if (!packed) continue; // Still on its way
      await unpackVoice(id, packed);
    }
    both.add(id);
    s.voices = [...both];
    save(KEY, s);
  }
  return sent;
}

/** Keeps the shared tasks the same on both phones. Works offline: what is waiting goes out later. */
export function useShare(tasks: Task[] | null, latest: RefObject<Task[]>, replace: (list: Task[]) => void, onNew: (added: Task[]) => void) {
  const [on, setOn] = useState(false);
  const state = useRef<Saved | null>(null);
  const line = useRef<ReturnType<typeof listen> | null>(null);
  const running = useRef(false);
  const again = useRef(false);
  const ready = tasks !== null;

  const run = useCallback(async () => {
    const s = state.current;
    if (!s) return;
    if (running.current) {
      again.current = true;
      return;
    }
    running.current = true;
    try {
      do {
        again.current = false;
        const { items, next } = changesToSend(latest.current, s.snap, ME);
        for (let i = 0; i < items.length; i += 200) await push(s.code, items.slice(i, i + 200));
        if (items.length) {
          s.snap = next;
          line.current?.tell();
        }
        const first = s.since === 0;
        const rows = await pull(s.code, s.since);
        if (rows.length) {
          const got = receive(latest.current, s.snap, rows, ME);
          s.snap = got.snap;
          s.since = Number(rows.at(-1)!.step);
          replace(got.tasks);
          if (!first && got.added.length) onNew(got.added);
          again.current ||= rows.length === 1000;
        }
        if (rows.length || items.length) save(KEY, s);
        const sent = await moveVoices(s, latest.current).catch((error) => console.log('voices', error));
        if (sent) line.current?.tell();
      } while (again.current);
    } catch (error) {
      // Offline or refused: everything stays here and is tried again
      console.log('share', error);
    } finally {
      running.current = false;
    }
  }, [latest, replace, onNew]);

  useEffect(() => {
    if (!ready) return;
    let closed = false;
    let timer: ReturnType<typeof setInterval>;
    const sub = AppState.addEventListener('change', (now) => now === 'active' && run());
    (async () => {
      const code = await homeCode();
      if (!code || closed) return;
      const saved = await load<Saved>(KEY);
      if (closed) return;
      state.current = saved?.code === code ? saved : { code, since: 0, snap: {} };
      setOn(true);
      setBring(async (id) => {
        const packed = await getVoice(code, id);
        if (packed) await unpackVoice(id, packed);
      });
      line.current = listen(code, run);
      timer = setInterval(run, CHECK_EVERY);
      run();
    })();
    return () => {
      closed = true;
      setBring(null);
      clearInterval(timer);
      sub.remove();
      line.current?.close();
    };
  }, [ready, run]);

  useEffect(() => {
    run();
  }, [tasks, run]);

  return on;
}
