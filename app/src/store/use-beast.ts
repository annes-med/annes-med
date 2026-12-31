import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { addDays, dateAt, todayKey } from './dates';
import { syncReminders } from './reminders';
import { load, save } from './storage';

// A day counter. Days are local YYYY-MM-DD keys.
// `hour` is when the count began on its first day; the parts of that day already gone do not belong to it.
type Saved = { start: string; hour?: number; past: { start: string; end: string }[]; words?: string; wins?: number };

/** The three parts of a day, and the hour when each one is behind you. They tick themselves. */
export const STAGES = [
  { name: 'الصباح', until: 12 },
  { name: 'العشية', until: 18 },
  { name: 'الليل', until: 22 },
];

const KEY = 'private.v1';
// Ninety days first, then further for whoever gets there
export const GOALS = [90, 180, 365];

/** Shown in a hard moment until the user writes their own. */
const WORDS = 'هذي اللحظة تفوت. ما تضيعش واش بنيت.';
// Squares on the map; whoever passes ninety days starts a fresh map
const MAP = 90;

const between = (from: string, to: string) => Math.max(0, Math.round((dateAt(to, '12:00').getTime() - dateAt(from, '12:00').getTime()) / 86400000));

export const daysText = (n: number) => (n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n >= 3 && n <= 10 ? `${n} أيام` : `${n} يوم`);

export function useBeast() {
  // undefined while loading, null before the first day
  const [data, setData] = useState<Saved | null | undefined>(undefined);
  const [today, setToday] = useState(todayKey);
  const [hour, setHour] = useState(() => new Date().getHours());

  useEffect(() => {
    load<Saved>(KEY).then(setData);
    // Earlier versions rang three times a day to ask for a tick
    syncReminders('stages', []).catch((error) => console.warn('reminders', error));
    const check = () => {
      setToday(todayKey());
      setHour(new Date().getHours());
    };
    const timer = setInterval(check, 20000);
    const sub = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);

  const put = (next: Saved) => {
    setData(next);
    save(KEY, next);
  };

  const days = data ? between(data.start, today) : 0;
  /** The parts of a day that have gone by since the count began. */
  const passedOn = (day: string) =>
    !data || day < data.start || day > today ? [] : STAGES.flatMap(({ until }, i) => (day === today && hour < until) || (day === data.start && (data.hour ?? 0) >= until) ? [] : [i]);
  const checked = passedOn(today);
  const first = Math.floor(days / MAP) * MAP;
  /** How many parts went by on each day of the map; null for days still to come. */
  const map = Array.from({ length: data ? MAP : 0 }, (_, i) => (first + i > days ? null : passedOn(addDays(data!.start, first + i)).length));
  const earliest = data?.past.at(-1)?.end;
  return {
    ready: data !== undefined,
    started: !!data,
    start: data?.start ?? today,
    past: data?.past ?? [],
    days,
    best: Math.max(days, ...(data?.past ?? []).map((r) => between(r.start, r.end))),
    goal: GOALS.find((g) => g > days) ?? Math.ceil((days + 1) / 365) * 365,
    canGoEarlier: !earliest || (data?.start ?? today) > earliest,
    canGoLater: (data?.start ?? today) < today,
    hour,
    checked,
    begin: () => put({ start: todayKey(), hour: new Date().getHours(), past: [] }),
    move: (n: number) => data && put({ ...data, start: addDays(data.start, n), hour: undefined }),
    restart: () => data && put({ ...data, start: todayKey(), hour: new Date().getHours(), past: [...data.past, { start: data.start, end: todayKey() }] }),
    map,
    /** The number of the map's first day, counting from 1. */
    mapFrom: first + 1,
    words: data?.words || WORDS,
    wins: data?.wins ?? 0,
    setWords: (words: string) => data && put({ ...data, words: words.trim() }),
    win: () => data && put({ ...data, wins: (data.wins ?? 0) + 1 }),
    lengthOf: between,
    stagesOn: (day: string) => passedOn(day).length,
  };
}

export type BeastApi = ReturnType<typeof useBeast>;
