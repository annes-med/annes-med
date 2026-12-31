import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { addDays, todayKey } from './dates';
import { pruneVoices } from '../audio/voice';
import type { Voice } from '../audio/voice-types';
import { isWeb } from '../theme';
import { planReminders } from './reminder-plan';
import { syncReminders } from './reminders';
import { load, save } from './storage';
import { NOTES_KEY, type Note } from './use-notes';

export type Task = {
  id: string;
  title: string;
  /** Every day from `date`, or once on `date`. */
  daily: boolean;
  date: string;
  /** HH:MM, optional. */
  time?: string;
  /** Ring at `time`. */
  remind?: boolean;
  voice?: Voice;
  /** Days on which the task was completed. */
  done: string[];
};

export type Draft = Pick<Task, 'title' | 'daily' | 'date' | 'time' | 'remind' | 'voice'>;

const KEY = 'tasks.v1';
// How many finished tasks were deleted, by the day they were done, so the week's summary still counts them
const LOG_KEY = 'done-log.v1';
type Log = Record<string, number>;
const KEEP_DAYS = 400;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

/** Example tasks, for the web preview only. */
const samples = (): Task[] => {
  const today = todayKey();
  const list: Draft[] = [
    { title: 'نشرب الما', daily: true, date: today },
    { title: 'نمشي 20 دقيقة', daily: true, date: today, time: '18:00', remind: true },
    { title: 'نشري الحوايج تاع الدار', daily: false, date: today, time: '10:30' },
    { title: 'نخلص فاتورة الضو', daily: false, date: addDays(today, 2) },
  ];
  return list.map((t) => ({ ...t, id: newId(), done: [] }));
};

/** The one day a one-time task appears on. Unfinished ones move along to today. */
const dayOf = (t: Task, today: string) => t.done[0] ?? (t.date < today ? today : t.date);

export function streak(t: Task, today: string) {
  let day = t.done.includes(today) ? today : addDays(today, -1);
  let n = 0;
  for (; t.done.includes(day); day = addDays(day, -1)) n++;
  return n;
}

export function useTasks() {
  const [tasks, setTasks] = useState<Task[] | null>(null);
  // Always the newest list, also between two renders
  const latest = useRef<Task[]>([]);
  const replace = useCallback((list: Task[]) => {
    latest.current = list;
    setTasks(list);
  }, []);
  const [today, setToday] = useState(todayKey());
  const [remindersBlocked, setRemindersBlocked] = useState(false);
  const [opened, setOpened] = useState(0);
  const [log, setLog] = useState<Log>({});

  useEffect(() => {
    load<Log>(LOG_KEY).then((saved) => saved && setLog(saved));
    Promise.all([load<Task[]>(KEY), load<Note[]>(NOTES_KEY)]).then(([saved, notes]) => {
      replace(saved ?? (isWeb ? samples() : []));
      // Recordings of deleted tasks and notes go at the next start, so undo can still bring them back
      if (saved) pruneVoices(new Set([...saved, ...(notes ?? [])].flatMap((t) => (t.voice ? [t.voice.id] : [])))).catch(() => {});
    });
    // Move to the new day when midnight passes or the app is opened again
    const check = () => setToday(todayKey());
    const timer = setInterval(check, 30_000);
    const sub = AppState.addEventListener('change', (state) => {
      check();
      if (state === 'active') setOpened((n) => n + 1);
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [replace]);

  useEffect(() => {
    if (tasks) save(KEY, tasks);
  }, [tasks]);

  // Also when the app is opened again: the permission or the dates ahead may have changed
  useEffect(() => {
    if (!tasks) return;
    syncReminders('tasks', planReminders(tasks, today))
      .then((allowed) => setRemindersBlocked(!allowed))
      .catch((error) => console.warn('reminders', error));
  }, [tasks, today, opened]);

  const update = useCallback((fn: (list: Task[]) => Task[]) => replace(fn(latest.current)), [replace]);

  const toggle = useCallback(
    (id: string, day: string) =>
      update((list) =>
        list.map((t) => {
          if (t.id !== id) return t;
          const done = t.done.includes(day) ? t.done.filter((d) => d !== day) : [...t.done, day].sort().slice(-KEEP_DAYS);
          return { ...t, done };
        }),
      ),
    [update],
  );

  const put = useCallback(
    (draft: Draft, id?: string) =>
      update((list) =>
        id ? list.map((t) => (t.id === id ? { ...t, ...draft } : t)) : [...list, { ...draft, id: newId(), done: [] }],
      ),
    [update],
  );

  const count = useCallback((days: string[], by: number) => {
    if (!days.length) return;
    setLog((old) => {
      const next = { ...old };
      for (const d of days) next[d] = Math.max(0, (next[d] ?? 0) + by);
      save(LOG_KEY, next);
      return next;
    });
  }, []);

  const remove = useCallback(
    (id: string) => {
      count(latest.current.find((t) => t.id === id)?.done ?? [], 1);
      update((list) => list.filter((t) => t.id !== id));
    },
    [count, update],
  );

  const restore = useCallback(
    (task: Task, index: number) => {
      count(task.done, -1);
      update((list) => [...list.slice(0, index), task, ...list.slice(index)]);
    },
    [count, update],
  );

  const forDay = useCallback(
    (day: string) =>
      (tasks ?? [])
        .filter((t) => (t.daily ? t.date <= day : dayOf(t, today) === day))
        // Timed tasks first, in order; the rest keep the order they were added in
        .sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99')),
    [tasks, today],
  );

  /** Puts these tasks in this order, in the places they already hold in the list. */
  const reorder = useCallback(
    (ids: string[]) =>
      update((list) => {
        const byId = new Map(list.map((t) => [t.id, t]));
        const next = ids.flatMap((id) => byId.get(id) ?? []);
        const moving = new Set(next.map((t) => t.id));
        return list.map((t) => (moving.has(t.id) ? next.shift()! : t));
      }),
    [update],
  );

  /** How much of a day was done, deleted tasks included. */
  const score = useCallback(
    (day: string) => {
      const list = forDay(day);
      const gone = log[day] ?? 0;
      return { done: list.filter((t) => t.done.includes(day)).length + gone, total: list.length + gone };
    },
    [forDay, log],
  );

  /** One-time tasks per day, for the calendar dots. */
  const marks = useMemo(() => {
    const count: Record<string, number> = {};
    for (const t of tasks ?? []) if (!t.daily) count[dayOf(t, today)] = (count[dayOf(t, today)] ?? 0) + 1;
    return count;
  }, [tasks, today]);

  return { ready: tasks !== null, tasks: tasks ?? [], today, remindersBlocked, marks, forDay, score, toggle, reorder, put, remove, restore };
}

export type TasksApi = ReturnType<typeof useTasks>;
