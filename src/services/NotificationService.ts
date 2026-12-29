import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const REMINDER = 'weather-sunscreen.reapply';
const CHANNEL = 'reminders';
export const supportsNotifications = true;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true,
  }),
});

export async function enableNotifications() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Weather Sunscreen', importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  return current.granted || (current.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
}

let tail = Promise.resolve();
export function replaceReminder(deadline: number | undefined, title: string, body: string) {
  const task = tail.then(async () => {
    await Notifications.cancelScheduledNotificationAsync(REMINDER);
    if (!deadline || deadline <= Date.now()) return;
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) throw new Error('Notifications disabled');
    if (deadline <= Date.now()) return;
    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER, content: { title, body, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(deadline), channelId: CHANNEL },
    });
  });
  tail = task.catch(() => {});
  return task;
}

export async function updateBadge(count: number) {
  await Notifications.setBadgeCountAsync(count);
}
