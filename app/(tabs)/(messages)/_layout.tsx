import { Stack } from 'expo-router';

export const unstable_settings = { initialRouteName: 'messages' };

export default function Layout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
