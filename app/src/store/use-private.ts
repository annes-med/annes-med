import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { addDays, dateAt, todayKey } from './dates';
import { planReminders } from './reminder-plan';
import { syncReminders } from './reminders';
import { load, save } from './storage';

// A day counter behind a number lock. Days are local YYYY-MM-DD keys.
type Saved = { pin: string; start: string; past: { start: string; end: string }[]; checks?: Record<string, number[]>; remind?: boolean };

/** The three parts of a day: when each one opens for ticking, and when it rings. */
export const STAGES = [
  { name: 'الصباح', from: 0, ring: '12:00' },
  { name: 'العشية', from: 13, ring: '18:00' },
  { name: 'الليل', from: 19, ring: '22:00' },
];

const KEY = 'private.v1';
// Ninety days first, then further for whoever gets there
export const GOALS = [90, 180, 365];

const between = (from: string, to: string) => Math.max(0, Math.round((dateAt(to, '12:00').getTime() - dateAt(from, '12:00').getTime()) / 86400000));

export const daysText = (n: number) => (n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n >= 3 && n <= 10 ? `${n} أيام` : `${n} يوم`);

export function usePrivate() {
  // undefined while loading, null before the first lock is made
  const [data, setData] = useState<Saved | null | undefined>(undefined);
  const [today, setToday] = useState(todayKey);
  const [hour, setHour] = useState(() => new Date().getHours());
  const [opened, setOpened] = useState(0);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    load<Saved>(KEY).then(setData);
    const check = () => {
      setToday(todayKey());
      setHour(new Date().getHours());
    };
    const timer = setInterval(check, 20000);
    const sub = AppState.addEventListener('change', (state) => {
      check();
      if (state === 'active') setOpened((n) => n + 1);
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);

  const remind = data?.remind ?? true;
  useEffect(() => {
    if (data === undefined) return;
    const plan =
      data && remind
        ? STAGES.flatMap(({ name, ring }, i) => {
            const done = data.checks?.[today]?.includes(i) ? [today] : [];
            return planReminders([{ title: 'كن وحشا', time: ring, remind: true, daily: true, date: data.start, done }], today).map((r) => ({
              ...r,
              body: `مرحلة ${name}: ادخل وكوشيها`,
            }));
          })
        : [];
    syncReminders('stages', plan)
      .then((allowed) => setBlocked(!allowed))
      .catch((error) => console.warn('reminders', error));
  }, [data, remind, today, opened]);

  const put = (next: Saved | null) => {
    setData(next);
    save(KEY, next);
  };

  const days = data ? between(data.start, today) : 0;
  const checked = data?.checks?.[today] ?? [];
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
    hour,
    checked,
    remind,
    blocked,
    toggleStage: (i: number) =>
      data && put({ ...data, checks: { ...data.checks, [today]: checked.includes(i) ? checked.filter((c) => c !== i) : [...checked, i] } }),
    toggleRemind: () => data && put({ ...data, remind: !remind }),
    create: (pin: string) => put({ pin, start: todayKey(), past: [] }),
    move: (n: number) => data && put({ ...data, start: addDays(data.start, n) }),
    restart: () => data && put({ ...data, start: todayKey(), checks: { ...data.checks, [today]: [] }, past: [...data.past, { start: data.start, end: todayKey() }] }),
    wipe: () => put(null),
    lengthOf: between,
  };
}

export type PrivateApi = ReturnType<typeof usePrivate>;
