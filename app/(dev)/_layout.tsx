import { Redirect, Stack } from 'expo-router';

export const unstable_settings = { initialRouteName: 'glass-gallery' };

export default function Layout() {
  if (!__DEV__) return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
