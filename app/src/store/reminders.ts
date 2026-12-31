import * as Notifications from 'expo-notifications';
import { Linking } from 'react-native';

import { TAKBIRS, type Takbir } from '../audio/takbirs';
import type { AlertCheck, Reminder, Source } from './reminder-plan';

const CHANNELS: Record<Source, { id: string; name: string }> = {
  tasks: { id: 'tasks', name: 'تنبيهات المهام' },
  stages: { id: 'tasks', name: 'تنبيهات المهام' },
  prayers: { id: 'prayers', name: 'أوقات الصلاة' },
};
// Android fixes the sound of a channel when it is made, so every voice has its own
export const takbirChannel = (id: Takbir, loud?: boolean) => `takbir-${loud ? 'loud-' : ''}${id}`;
const { DATE, DAILY } = Notifications.SchedulableTriggerInputTypes;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

async function makeTakbirChannel(id: Takbir, loud?: boolean) {
  await Notifications.setNotificationChannelAsync(takbirChannel(id, loud), {
    name: `التكبير قبل الأذان: ${TAKBIRS[id].name}${loud ? '، حتى في الصامت' : ''}`,
    importance: Notifications.AndroidImportance.HIGH,
    sound: `takbir_${id}.mp3`,
    vibrationPattern: [0, 250, 200, 250],
    audioAttributes: {
      usage: loud ? Notifications.AndroidAudioUsage.ALARM : Notifications.AndroidAudioUsage.NOTIFICATION,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
  });
}

let queue: Promise<unknown> = Promise.resolve();

/** Replace the scheduled reminders of one source. Resolves to false when the phone does not allow notifications. */
export function syncReminders(source: Source, next: Reminder[]): Promise<boolean> {
  const run = queue.then(async () => {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    // The rest belongs to other sources, or to an older version that did not name its reminders
    const others = Object.keys(CHANNELS).filter((s) => s !== source);
    // The names used again below are written over, so an alert is never missing while the rest is planned
    const used = new Set(next.map((_, i) => `${source}-${i}`));
    const old = scheduled.filter((n) => !used.has(n.identifier) && !others.some((s) => n.identifier.startsWith(`${s}-`)));
    await Promise.all(old.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
    if (next.length === 0) return true;
    const channelId = CHANNELS[source].id;
    // On Android 13+ the channel has to exist before the permission question can appear
    await Notifications.setNotificationChannelAsync(channelId, {
      name: CHANNELS[source].name,
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 200, 250],
    });
    const first = next.find((r) => r.takbir);
    if (first) await makeTakbirChannel(first.takbir!, first.loud);
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return false;
    for (const [i, r] of next.entries()) {
      const channel = r.takbir ? takbirChannel(r.takbir, r.loud) : channelId;
      await Notifications.scheduleNotificationAsync({
        identifier: `${source}-${i}`,
        content: { title: r.title, body: r.body ?? 'حان وقت المهمة', sound: r.takbir ? `takbir_${r.takbir}.mp3` : true },
        trigger:
          'at' in r
            ? { type: DATE, date: r.at, channelId: channel, delivery: 'alarmClock' }
            : { type: DAILY, hour: r.hour, minute: r.minute, channelId: channel, delivery: 'alarmClock' },
      });
    }
    return true;
  });
  queue = run.catch(() => {});
  return run;
}

/** Reads back from the phone what was really planned. */
export async function checkAlerts(takbir: Takbir | null, loud: boolean): Promise<AlertCheck> {
  await queue;
  const [permission, scheduled, channel] = await Promise.all([
    Notifications.getPermissionsAsync(),
    Notifications.getAllScheduledNotificationsAsync(),
    Notifications.getNotificationChannelAsync(takbir ? takbirChannel(takbir, loud) : CHANNELS.prayers.id),
  ]);
  const times = scheduled
    .filter((n) => n.identifier.startsWith('prayers-'))
    .map((n) => Number((n.trigger as { value?: number } | null)?.value))
    .filter((t) => t > Date.now())
    .sort((a, b) => a - b);
  return {
    allowed: permission.granted,
    open: !channel || channel.importance !== Notifications.AndroidImportance.NONE,
    planned: times.length,
    next: times.length ? new Date(times[0]) : null,
  };
}

/** Rings the way a prayer does, a few seconds from now. */
export async function tryAlert(takbir: Takbir | null, loud: boolean, seconds: number) {
  if (takbir) await makeTakbirChannel(takbir, loud);
  await Notifications.scheduleNotificationAsync({
    identifier: 'tasks-try', // cleared the next time the tasks are planned
    content: { title: 'تجربة التنبيه', body: 'هكذا يجيك قبل الصلاة', sound: takbir ? `takbir_${takbir}.mp3` : true },
    trigger: { type: DATE, date: new Date(Date.now() + seconds * 1000), channelId: takbir ? takbirChannel(takbir, loud) : CHANNELS.prayers.id, delivery: 'alarmClock' },
  });
}

export const openSettings = () => Linking.openSettings();

/** The phone shows the reminder itself; only the web preview needs this. */
export const onRing = (_show: (reminder: Reminder) => void) => () => {};
