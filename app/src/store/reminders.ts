import * as Notifications from 'expo-notifications';
import { Linking } from 'react-native';

import type { Reminder } from './reminder-plan';

const CHANNEL = 'tasks';
const { DATE, DAILY } = Notifications.SchedulableTriggerInputTypes;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

let queue: Promise<unknown> = Promise.resolve();

/** Replace every scheduled reminder. Resolves to false when the phone does not allow notifications. */
export function syncReminders(plan: Reminder[]): Promise<boolean> {
  const run = queue.then(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (plan.length === 0) return true;
    // On Android 13+ the channel has to exist before the permission question can appear
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'تنبيهات المهام',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 200, 250],
    });
    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync();
    if (!permission.granted) return false;
    for (const r of plan) {
      await Notifications.scheduleNotificationAsync({
        content: { title: r.title, body: 'حان وقت المهمة', sound: true },
        trigger:
          'at' in r
            ? { type: DATE, date: r.at, channelId: CHANNEL, delivery: 'alarmClock' }
            : { type: DAILY, hour: r.hour, minute: r.minute, channelId: CHANNEL, delivery: 'alarmClock' },
      });
    }
    return true;
  });
  queue = run.catch(() => {});
  return run;
}

export const openSettings = () => Linking.openSettings();

/** The phone shows the reminder itself; only the web preview needs this. */
export const onRing = (_show: (title: string) => void) => () => {};
