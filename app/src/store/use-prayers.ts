import { useEffect, useMemo, useState } from 'react';

import { TAKBIRS, type Takbir } from '../audio/takbirs';
import { todayKey } from './dates';
import { prayerClock, prayersFrom, prayersOn, type PrayerId } from './prayer-times';
import type { Reminder } from './reminder-plan';
import { syncReminders } from './reminders';
import { load, save } from './storage';
import { useNow } from './use-now';
import { WILAYAS } from './wilayas';

/** `takbir` is the voice heard before each adhan: nothing saved means the first one, null means none. */
type Saved = { wilaya: number; muted: PrayerId[]; takbir?: Takbir | null; /** The takbir is heard on a silent phone too. */ loud?: boolean };

const KEY = 'prayers.v1';
// Prayer times move every day, so each one is planned by its date and renewed when the app opens
const AHEAD_DAYS = 14;
const EARLY = 2 * 60_000;

export function usePrayers() {
  // undefined while loading, null until a wilaya is chosen
  const [data, setData] = useState<Saved | null | undefined>(undefined);
  const [again, setAgain] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const now = useNow();
  const today = todayKey();

  useEffect(() => {
    load<Saved>(KEY).then((saved) => setData(saved && WILAYAS[saved.wilaya] ? saved : null));
  }, []);

  const wilaya = data?.wilaya;
  const loud = !!data?.loud;
  const takbir = data?.takbir === null ? null : data?.takbir && TAKBIRS[data.takbir] ? data.takbir : 'saba';
  const ahead = useMemo(() => (wilaya === undefined ? [] : prayersFrom(today, AHEAD_DAYS, wilaya)), [today, wilaya]);

  useEffect(() => {
    if (data === undefined) return;
    const start = Date.now();
    const plan = ahead
      .filter((t) => !data?.muted.includes(t.id))
      .flatMap((t): (Reminder & { at: Date })[] => [
        ...(takbir ? [{ title: `باقي دقيقتين على ${t.name}`, body: 'الله أكبر، الله أكبر', at: new Date(t.at.getTime() - EARLY), takbir, loud }] : []),
        { title: `حان وقت ${t.name}`, body: `حسب توقيت ${WILAYAS[data!.wilaya][0]}`, at: t.at },
      ])
      .filter((r) => r.at.getTime() > start);
    syncReminders('prayers', plan)
      .then((allowed) => setBlocked(!allowed))
      .catch((error) => console.warn('reminders', error));
    // `again` plans everything anew, when the check finds nothing planned
  }, [data, ahead, takbir, loud, again]);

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
    /** HH:MM of a prayer, once a wilaya is chosen. */
    clockOf: (day: string, id: PrayerId) => {
      const at = wilaya === undefined ? undefined : prayersOn(day, wilaya).find((t) => t.id === id)?.at;
      return at && prayerClock(at);
    },
    muted: data?.muted ?? [],
    blocked,
    loud,
    setLoud: (next: boolean) => data && put({ ...data, loud: next }),
    planAgain: () => setAgain((n) => n + 1),
    takbir,
    setTakbir: (next: Takbir | null) => data && put({ ...data, takbir: next }),
    choose: (i: number) => put({ ...data, wilaya: i, muted: data?.muted ?? [] }),
    toggle: (id: PrayerId) => data && put({ ...data, muted: data.muted.includes(id) ? data.muted.filter((m) => m !== id) : [...data.muted, id] }),
  };
}

export type PrayersApi = ReturnType<typeof usePrayers>;
