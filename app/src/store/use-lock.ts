import * as Local from 'expo-local-authentication';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { isWeb } from '../theme';
import { load, save } from './storage';

const KEY = 'lock.v1';
/** A quick look at another app does not ask for the finger again. */
const GRACE = 60_000;

const ask = async () => {
  if (isWeb) return true; // a page cannot reach the fingerprint reader; the preview only shows how it looks
  const result = await Local.authenticateAsync({ promptMessage: 'افتح يومي', cancelLabel: 'رجوع' });
  return result.success;
};
/** A finger, a face or a screen code is set on this phone. Without one, a lock would shut the user out. */
const possible = async () => isWeb || (await Local.getEnrolledLevelAsync()) !== Local.SecurityLevel.NONE;

/** The app opens with the fingerprint, or with the phone's own screen code when the finger is not read. */
export function useLock() {
  // null while it is being decided
  const [locked, setLocked] = useState<boolean | null>(null);
  const [on, setOn] = useState(true);
  const [can, setCan] = useState(true);
  const asking = useRef(false);
  const now = useRef({ on, locked });
  now.current = { on, locked };

  const open = useCallback(async () => {
    if (asking.current) return;
    asking.current = true;
    const ok = await ask().catch(() => false);
    asking.current = false;
    if (ok) setLocked(false);
  }, []);

  useEffect(() => {
    Promise.all([load<{ on: boolean }>(KEY), possible().catch(() => false)]).then(([saved, able]) => {
      const wanted = saved?.on ?? true;
      setOn(wanted);
      setCan(able);
      setLocked(wanted && able);
    });
    let left = 0;
    const sub = AppState.addEventListener('change', async (state) => {
      if (state === 'background') left = Date.now();
      else if (state === 'active' && left && !asking.current) {
        const away = Date.now() - left;
        left = 0;
        if (now.current.locked === false && now.current.on && away > GRACE) setLocked(await possible().catch(() => false));
        else setCan(await possible().catch(() => false));
      }
    });
    return () => sub.remove();
  }, []);

  /** Turning it off takes the finger too. */
  const change = async (next: boolean) => {
    if (!next && !(await ask().catch(() => false))) return;
    setOn(next);
    save(KEY, { on: next });
  };

  return { locked, on: on && can, can, open, change };
}

export type LockApi = ReturnType<typeof useLock>;
