import { addDays, fullDate } from './dates';
import type { Prayer } from './prayer-times';
import { prayerClock } from './prayer-times';
import type { Task } from './use-tasks';

export type WidgetDay = { date: string; tasks: string[]; empty: string; beast: string };
export type WidgetData = { days: Record<string, WidgetDay>; prayers: { at: number; text: string; short: string }[] };

const AHEAD_DAYS = 14;

/** What the home-screen widget shows, worked out for the days ahead because it runs while the app is closed. */
export function planWidget(tasks: Task[], today: string, beastDays: number | null, prayers: Prayer[]): WidgetData {
  const days: WidgetData['days'] = {};
  for (let i = 0; i < AHEAD_DAYS; i++) {
    const day = addDays(today, i);
    // Unfinished one-time tasks move along to the next day
    const due = tasks.filter((t) => t.date <= day && (t.daily || t.done.length === 0 || t.done[0] === day));
    const left = due.filter((t) => !t.done.includes(day)).sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'));
    days[day] = {
      date: fullDate(day),
      tasks: left.map((t) => (t.time ? `${t.time}  ${t.title}` : `•  ${t.title}`)),
      empty: due.length ? 'كملت كامل المهام' : 'ما كاين والو اليوم',
      beast: beastDays === null ? '' : `🔥 ${beastDays + i}`,
    };
  }
  return { days, prayers: prayers.map((t) => ({ at: t.at.getTime(), text: `الصلاة الجاية: ${t.name} ${prayerClock(t.at)}`, short: `${t.name} ${prayerClock(t.at)}` })) };
}
