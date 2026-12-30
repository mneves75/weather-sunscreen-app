import { notificationAsync, NotificationFeedbackType } from 'expo-haptics';
import { Platform } from 'react-native';

export function confirmSave() {
  if (Platform.OS !== 'web') void notificationAsync(NotificationFeedbackType.Success).catch(() => {});
}
