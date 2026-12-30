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

// 1.2.3 used a fixed ID. Earlier versions used random IDs and two known translations.
async function retireLegacyReminders() {
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  for (const { identifier, content } of pending) {
    if (identifier === REMINDER) continue;
    const en = content.title === '☀️ Sunscreen Reapplication' &&
      content.body === "It's time to reapply your sunscreen for continued protection!";
    const pt = content.title === '☀️ Reaplicar Protetor Solar' &&
      content.body === 'É hora de reaplicar o protetor solar para manter a proteção!';
    if (identifier === 'sunscreen-reapply' || en || pt) await Notifications.cancelScheduledNotificationAsync(identifier);
  }
}

let reconciled = false;
let tail = Promise.resolve();
export function replaceReminder(deadline: number | undefined, title: string, body: string) {
  const task = tail.then(async () => {
    if (!reconciled) {
      await retireLegacyReminders();
      reconciled = true;
    }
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
