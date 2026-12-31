import { playTakbir } from '../audio/takbir-player';
import type { Reminder, Source } from './reminder-plan';

// Browser preview: reminders appear inside the page, and only while it is open.
const plans: Record<Source, Reminder[]> = { tasks: [], stages: [], prayers: [] };

export async function syncReminders(source: Source, next: Reminder[]) {
  plans[source] = next;
  return true;
}

export const openSettings = () => {};

export function onRing(show: (reminder: Reminder) => void) {
  let last = Date.now();
  const timer = setInterval(() => {
    const now = Date.now();
    for (const r of Object.values(plans).flat()) {
      const at = 'at' in r ? r.at.getTime() : new Date().setHours(r.hour, r.minute, 0, 0);
      if (at > last && at <= now) {
        show(r);
        if (r.takbir) playTakbir(r.takbir);
      }
    }
    last = now;
  }, 1000);
  return () => clearInterval(timer);
}
