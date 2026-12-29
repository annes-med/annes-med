import { useEffect, useMemo, useState } from 'react';

import { todayKey } from './dates';
import { prayersFrom, prayersOn, type PrayerId } from './prayer-times';
import { syncReminders } from './reminders';
import { load, save } from './storage';
import { useNow } from './use-now';
import { WILAYAS } from './wilayas';

type Saved = { wilaya: number; muted: PrayerId[] };

const KEY = 'prayers.v1';
// Prayer times move every day, so each one is planned by its date and renewed when the app opens
const AHEAD_DAYS = 14;

export function usePrayers() {
  // undefined while loading, null until a wilaya is chosen
  const [data, setData] = useState<Saved | null | undefined>(undefined);
  const [blocked, setBlocked] = useState(false);
  const now = useNow();
  const today = todayKey();

  useEffect(() => {
    load<Saved>(KEY).then((saved) => setData(saved && WILAYAS[saved.wilaya] ? saved : null));
  }, []);

  const wilaya = data?.wilaya;
  const ahead = useMemo(() => (wilaya === undefined ? [] : prayersFrom(today, AHEAD_DAYS, wilaya)), [today, wilaya]);

  useEffect(() => {
    if (data === undefined) return;
    const start = Date.now();
    const plan = ahead
      .filter((t) => t.at.getTime() > start && !data?.muted.includes(t.id))
      .map((t) => ({ title: `حان وقت ${t.name}`, body: `حسب توقيت ${WILAYAS[data!.wilaya][0]}`, at: t.at }));
    syncReminders('prayers', plan)
      .then((allowed) => setBlocked(!allowed))
      .catch((error) => console.warn('reminders', error));
  }, [data, ahead]);

  const put = (next: Saved) => {
    setData(next);
    save(KEY, next);
  };

  return {
    ready: data !== undefined,
    now,
    wilaya,
    place: wilaya === undefined ? '' : WILAYAS[wilaya][0],
    list: useMemo(() => (wilaya === undefined ? [] : prayersOn(today, wilaya)), [today, wilaya]),
    ahead,
    next: ahead.find((t) => t.at > now),
    muted: data?.muted ?? [],
    blocked,
    choose: (i: number) => put({ wilaya: i, muted: data?.muted ?? [] }),
    toggle: (id: PrayerId) => data && put({ ...data, muted: data.muted.includes(id) ? data.muted.filter((m) => m !== id) : [...data.muted, id] }),
  };
}

export type PrayersApi = ReturnType<typeof usePrayers>;
