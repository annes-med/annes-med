import type { Reminder } from './reminder-plan';

// Browser preview: reminders appear inside the page, and only while it is open.
let plan: Reminder[] = [];

export async function syncReminders(next: Reminder[]) {
  plan = next;
  return true;
}

export const openSettings = () => {};

export function onRing(show: (title: string) => void) {
  let last = Date.now();
  const timer = setInterval(() => {
    const now = Date.now();
    for (const r of plan) {
      const at = 'at' in r ? r.at.getTime() : new Date().setHours(r.hour, r.minute, 0, 0);
      if (at > last && at <= now) show(r.title);
    }
    last = now;
  }, 1000);
  return () => clearInterval(timer);
}
