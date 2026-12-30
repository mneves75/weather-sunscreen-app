import { Tabs } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import Bell from 'lucide-react-native/icons/bell';
import House from 'lucide-react-native/icons/house';
import Settings from 'lucide-react-native/icons/settings';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet } from 'react-native';
import { useColors } from '@/src/theme/theme';
import { useMessages } from '@/src/context/MessagesContext';

export const unstable_settings = { initialRouteName: '(home)' };

export default function TabLayout() {
  const colors = useColors();
  const { unreadCount } = useMessages();
  const { t } = useTranslation();
  const badge = unreadCount ? String(unreadCount) : undefined;
  if (Platform.OS === 'ios' && parseInt(Platform.Version, 10) >= 26) {
    return (
      <NativeTabs minimizeBehavior="onScrollDown" tintColor={colors.primary}>
        <NativeTabs.Trigger name="(home)">
          <NativeTabs.Trigger.Label>{t('tabs.home')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(messages)">
          <NativeTabs.Trigger.Label>{t('tabs.messages')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: 'bell', selected: 'bell.fill' }} />
          {badge && <NativeTabs.Trigger.Badge>{badge}</NativeTabs.Trigger.Badge>}
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(styles)">
          <NativeTabs.Trigger.Label>{t('tabs.settings')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} />
        </NativeTabs.Trigger>
      </NativeTabs>
    );
  }
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.onSurfaceVariant,
      tabBarStyle: [styles.tabs, { backgroundColor: colors.surface, borderTopColor: colors.outlineVariant }],
      tabBarLabelStyle: styles.label,
    }}>
      <Tabs.Screen name="(home)" options={{ title: t('tabs.home'), tabBarIcon: p => <House {...p} /> }} />
      <Tabs.Screen name="(messages)" options={{ title: t('tabs.messages'), tabBarBadge: badge, tabBarIcon: p => <Bell {...p} /> }} />
      <Tabs.Screen name="(styles)" options={{ title: t('tabs.settings'), tabBarIcon: p => <Settings {...p} /> }} />
    </Tabs>
  );
}
const styles = StyleSheet.create({ tabs: { minHeight: 60 }, label: { minWidth: 104, textAlign: 'center', fontWeight: '600', fontSize: 12 } });
