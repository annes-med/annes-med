import type { Who } from '../who';
import type { Change, Row } from './cloud';
import type { Task } from './use-tasks';

/** What the server had, last time we spoke: each shared task's text by id. */
export type Snap = Record<string, string>;

export const isShared = (t: Task, me: Who) => me === 'her' || !!t.by || !!t.shared;

/** The part of a task both phones see. Reminders stay on their own phone. */
const wire = (t: Task, me: Who) => ({ title: t.title, daily: t.daily, date: t.date, time: t.time ?? null, done: t.done, by: t.by ?? me, voice: t.voice ? { id: t.voice.id, seconds: t.voice.seconds } : null });
const text = (t: Task, me: Who) => JSON.stringify(wire(t, me));

export function changesToSend(tasks: Task[], snap: Snap, me: Who): { items: Change[]; next: Snap } {
  const next: Snap = {};
  const items: Change[] = [];
  for (const t of tasks) {
    if (!isShared(t, me)) continue;
    next[t.id] = text(t, me);
    if (snap[t.id] !== next[t.id]) items.push({ id: t.id, data: wire(t, me) });
  }
  for (const id of Object.keys(snap)) if (!(id in next)) items.push({ id, deleted: true });
  return { items, next };
}

export function receive(tasks: Task[], snap: Snap, rows: Row[], me: Who) {
  let list = tasks;
  const nextSnap = { ...snap };
  const added: Task[] = [];
  for (const row of rows) {
    const mine = list.find((t) => t.id === row.id);
    // Changed here since we last sent: ours goes out next, and wins
    const waiting = mine ? isShared(mine, me) && snap[row.id] !== undefined && text(mine, me) !== nextSnap[row.id] : row.id in nextSnap;
    if (waiting) continue;
    if (row.deleted) {
      if (mine && row.id in nextSnap) list = list.filter((t) => t.id !== row.id);
      delete nextSnap[row.id];
      continue;
    }
    const d = row.data as ReturnType<typeof wire>;
    const task: Task = {
      ...mine,
      id: row.id,
      title: String(d.title),
      daily: !!d.daily,
      date: String(d.date),
      time: d.time ?? undefined,
      done: Array.isArray(d.done) ? d.done.map(String) : [],
      voice: d.voice ? { id: String(d.voice.id), seconds: Number(d.voice.seconds) } : undefined,
      by: d.by === me ? undefined : d.by,
      shared: true,
    };
    list = mine ? list.map((t) => (t.id === row.id ? task : t)) : [...list, task];
    if (!mine && task.by) added.push(task);
    nextSnap[row.id] = text(task, me);
  }
  return { tasks: list, snap: nextSnap, added };
}
