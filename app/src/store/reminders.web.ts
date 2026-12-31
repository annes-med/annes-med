import { playTakbir } from '../audio/takbir-player';
import type { Takbir } from '../audio/takbirs';
import type { AlertCheck, Reminder, Source } from './reminder-plan';

// Browser preview: reminders appear inside the page, and only while it is open.
const plans: Record<Source, Reminder[]> = { tasks: [], stages: [], prayers: [] };

export async function syncReminders(source: Source, next: Reminder[]) {
  plans[source] = next;
  return true;
}

export const openSettings = () => {};

export const takbirChannel = (id: Takbir) => id;

export async function checkAlerts(): Promise<AlertCheck> {
  const times = plans.prayers.flatMap((r) => ('at' in r && r.at.getTime() > Date.now() ? [r.at.getTime()] : [])).sort((a, b) => a - b);
  return { allowed: true, open: true, planned: times.length, next: times.length ? new Date(times[0]) : null };
}

export async function tryAlert(takbir: Takbir | null, _loud: boolean, seconds: number) {
  plans.stages = [{ title: 'تجربة التنبيه', body: 'هكذا يجيك قبل الصلاة', at: new Date(Date.now() + seconds * 1000), takbir: takbir ?? undefined }];
}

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
