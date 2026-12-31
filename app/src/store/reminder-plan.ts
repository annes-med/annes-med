import type { Takbir } from '../audio/takbirs';
import { addDays, dateAt } from './dates';
import type { Task } from './use-tasks';

export type Reminder = { title: string; body?: string; /** Rings with this voice instead of the phone's sound. */ takbir?: Takbir; /** Heard even when the phone is silent, as an alarm is. */ loud?: boolean } & ({ at: Date } | { hour: number; minute: number });

/** What is known about the alerts of the prayers, for the checking page. */
export type AlertCheck = { allowed: boolean; /** The channel was not turned off in the settings. */ open: boolean; planned: number; next: Date | null };

/** Who a reminder belongs to; each part of the app replaces only its own. */
export type Source = 'tasks' | 'stages' | 'prayers';

const AHEAD_DAYS = 14;

/** What should ring from `now` on: a repeating reminder for daily tasks, a dated one for the rest. */
export function planReminders(tasks: Pick<Task, 'title' | 'time' | 'remind' | 'daily' | 'date' | 'done'>[], today: string, now = new Date()): Reminder[] {
  const plan: Reminder[] = [];
  for (const { title, time, remind, daily, date, done } of tasks) {
    if (!time || !remind) continue;
    if (!daily) {
      const at = dateAt(date, time);
      if (done.length === 0 && at > now) plan.push({ title, at });
      continue;
    }
    const [hour, minute] = time.split(':').map(Number);
    const doneEarly = done.includes(today) && dateAt(today, time) > now;
    if (!doneEarly && date <= today) {
      plan.push({ title, hour, minute });
      continue;
    }
    // Skip today (already done) or wait for the first day; single dates, renewed whenever the app opens
    const first = date > today ? date : addDays(today, 1);
    for (let i = 0; i < AHEAD_DAYS; i++) plan.push({ title, at: dateAt(addDays(first, i), time) });
  }
  return plan;
}
