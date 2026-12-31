import * as Notifications from 'expo-notifications';
import { Linking } from 'react-native';

import { TAKBIRS, type Takbir } from '../audio/takbirs';
import type { Reminder, Source } from './reminder-plan';

const CHANNELS: Record<Source, { id: string; name: string }> = {
  tasks: { id: 'tasks', name: 'تنبيهات المهام' },
  stages: { id: 'tasks', name: 'تنبيهات المهام' },
  prayers: { id: 'prayers', name: 'أوقات الصلاة' },
};
// Android fixes the sound of a channel when it is made, so every voice has its own
const takbirChannel = (id: Takbir) => `takbir-${id}`;
const { DATE, DAILY } = Notifications.SchedulableTriggerInputTypes;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

let queue: Promise<unknown> = Promise.resolve();

/** Replace the scheduled reminders of one source. Resolves to false when the phone does not allow notifications. */
export function syncReminders(source: Source, next: Reminder[]): Promise<boolean> {
  const run = queue.then(async () => {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    // The rest belongs to other sources, or to an older version that did not name its reminders
    const others = Object.keys(CHANNELS).filter((s) => s !== source);
    const old = scheduled.filter((n) => !others.some((s) => n.identifier.startsWith(`${s}-`)));
    await Promise.all(old.map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
    if (next.length === 0) return true;
    const channelId = CHANNELS[source].id;
    // On Android 13+ the channel has to exist before the permission question can appear
    await Notifications.setNotificationChannelAsync(channelId, {
      name: CHANNELS[source].name,
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 200, 250],
    });
    for (const id of new Set(next.flatMap((r) => r.takbir ?? []))) {
      await Notifications.setNotificationChannelAsync(takbirChannel(id), {
        name: `التكبير قبل الأذان: ${TAKBIRS[id].name}`,
        importance: Notifications.AndroidImportance.HIGH,
        sound: `takbir_${id}.mp3`,
        vibrationPattern: [0, 250, 200, 250],
      });
    }
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return false;
    for (const [i, r] of next.entries()) {
      const channel = r.takbir ? takbirChannel(r.takbir) : channelId;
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

export const openSettings = () => Linking.openSettings();

/** The phone shows the reminder itself; only the web preview needs this. */
export const onRing = (_show: (reminder: Reminder) => void) => () => {};
