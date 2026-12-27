import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { addDays, todayKey } from './dates';
import { load, save } from './storage';

export type Task = {
  id: string;
  title: string;
  /** Every day from `date`, or once on `date`. */
  daily: boolean;
  date: string;
  /** HH:MM, optional. */
  time?: string;
  /** Days on which the task was completed. */
  done: string[];
};

export type Draft = Pick<Task, 'title' | 'daily' | 'date' | 'time'>;

const KEY = 'tasks.v1';
const KEEP_DAYS = 400;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const samples = (): Task[] => {
  const today = todayKey();
  const list: Draft[] = [
    { title: 'نشرب الما', daily: true, date: today },
    { title: 'نمشي 20 دقيقة', daily: true, date: today, time: '18:00' },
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
  const [today, setToday] = useState(todayKey());

  useEffect(() => {
    load<Task[]>(KEY).then((saved) => setTasks(saved ?? samples()));
    // Move to the new day when midnight passes or the app is opened again
    const check = () => setToday(todayKey());
    const timer = setInterval(check, 30_000);
    const sub = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (tasks) save(KEY, tasks);
  }, [tasks]);

  const update = useCallback((fn: (list: Task[]) => Task[]) => setTasks((list) => fn(list ?? [])), []);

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

  const remove = useCallback((id: string) => update((list) => list.filter((t) => t.id !== id)), [update]);

  const restore = useCallback(
    (task: Task, index: number) => update((list) => [...list.slice(0, index), task, ...list.slice(index)]),
    [update],
  );

  const forDay = useCallback(
    (day: string) =>
      (tasks ?? [])
        .filter((t) => (t.daily ? t.date <= day : dayOf(t, today) === day))
        // Timed tasks first, in order; the rest keep the order they were added in
        .sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99')),
    [tasks, today],
  );

  /** One-time tasks per day, for the calendar dots. */
  const marks = useMemo(() => {
    const count: Record<string, number> = {};
    for (const t of tasks ?? []) if (!t.daily) count[dayOf(t, today)] = (count[dayOf(t, today)] ?? 0) + 1;
    return count;
  }, [tasks, today]);

  return { ready: tasks !== null, tasks: tasks ?? [], today, marks, forDay, toggle, put, remove, restore };
}

export type TasksApi = ReturnType<typeof useTasks>;
