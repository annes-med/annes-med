import { useEffect, useState } from 'react';

import { addDays, dateAt, todayKey } from './dates';
import { load, save } from './storage';

// A day counter behind a number lock. Days are local YYYY-MM-DD keys.
type Saved = { pin: string; start: string; past: { start: string; end: string }[] };

const KEY = 'private.v1';
export const GOALS = [3, 7, 14, 30, 60, 90, 180, 365];

const between = (from: string, to: string) => Math.max(0, Math.round((dateAt(to, '12:00').getTime() - dateAt(from, '12:00').getTime()) / 86400000));

export const daysText = (n: number) => (n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n >= 3 && n <= 10 ? `${n} أيام` : `${n} يوم`);

export function usePrivate() {
  // undefined while loading, null before the first lock is made
  const [data, setData] = useState<Saved | null | undefined>(undefined);
  const [today, setToday] = useState(todayKey);

  useEffect(() => {
    load<Saved>(KEY).then(setData);
    const timer = setInterval(() => setToday(todayKey()), 20000);
    return () => clearInterval(timer);
  }, []);

  const put = (next: Saved | null) => {
    setData(next);
    save(KEY, next);
  };

  const days = data ? between(data.start, today) : 0;
  const earliest = data?.past.at(-1)?.end;
  return {
    ready: data !== undefined,
    pin: data?.pin,
    start: data?.start ?? today,
    past: data?.past ?? [],
    days,
    best: Math.max(days, ...(data?.past ?? []).map((r) => between(r.start, r.end))),
    goal: GOALS.find((g) => g > days) ?? Math.ceil((days + 1) / 365) * 365,
    canGoEarlier: !earliest || (data?.start ?? today) > earliest,
    canGoLater: (data?.start ?? today) < today,
    create: (pin: string) => put({ pin, start: todayKey(), past: [] }),
    move: (n: number) => data && put({ ...data, start: addDays(data.start, n) }),
    restart: () => data && put({ ...data, start: todayKey(), past: [...data.past, { start: data.start, end: todayKey() }] }),
    wipe: () => put(null),
    lengthOf: between,
  };
}

export type PrivateApi = ReturnType<typeof usePrivate>;
