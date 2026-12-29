import { useRouter } from 'expo-router';
import AlarmClock from 'lucide-react-native/icons/alarm-clock';
import Check from 'lucide-react-native/icons/check';
import TimerReset from 'lucide-react-native/icons/timer-reset';
import { View, Switch } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/src/context/SettingsContext';
import { useSunscreen } from '@/src/context/SunscreenContext';
import { useWeather } from '@/src/context/WeatherContext';
import { supportsNotifications } from '@/src/services/NotificationService';
import { useColors } from '@/src/theme/theme';
import { Action, Card, Copy, s } from '../ui/Layout';

export function SunscreenTracker() {
  const { t } = useTranslation();
  const timer = useSunscreen();
  const router = useRouter();
  const { uvIndex } = useWeather();
  const { preferences } = useSettings();
  const colors = useColors();
  const current = timer.currentApplication;
  const label = timer.phase === 'due' ? t('sunscreen.reapplyNeeded') : t('ui.reminder');
  return <Card>
    <View style={s.row}>
      <AlarmClock color={colors.primary} size={24} />
      <Copy tone="title">{label}</Copy>
    </View>
    {current ? <>
      <Copy tone="value">{timer.phase === 'due' ? t('sunscreen.expired') : timer.remaining + ' min'}</Copy>
      <Copy tone="label">{t('sunscreen.appliedAt')} {new Date(current.appliedAt).toLocaleTimeString(preferences.locale, {
        hour: '2-digit', minute: '2-digit', hour12: preferences.timeFormat === 'system' ? undefined : preferences.timeFormat === '12h',
      })}{current.uvIndex != null ? '  ·  UV ' + current.uvIndex : ''}</Copy>
    </> : <View style={s.between}>
      <Copy>{t('sunscreen.swimmingMode')}</Copy>
      <Switch accessibilityLabel={t('sunscreen.swimmingMode')} disabled={timer.busy} value={!!timer.isSwimming}
        onValueChange={timer.toggleSwimming} />
    </View>}
    <Copy tone="label">{t(timer.isSwimming ? 'ui.swimming' : 'ui.label')}</Copy>
    {timer.failed && <Copy>{t('ui.saveFailed')}</Copy>}
    {timer.notificationFailed && <Copy>{t('ui.noNotification')}</Copy>}
    {!uvIndex && <Copy>{t('ui.genericTimer')}</Copy>}
    <Action primary label={t(current ? 'sunscreen.reapply' : 'sunscreen.apply')}
      disabled={timer.busy} onPress={timer.apply} icon={current ? TimerReset : Check} />
    {current && <Action label={t('sunscreen.clear')} disabled={timer.busy} onPress={timer.clear} />}
    {!supportsNotifications ? <Copy tone="small">{t('ui.webTimer')}</Copy> :
      !preferences.notificationsEnabled && <Action label={t('ui.enableReminder')} onPress={() => router.push('/settings')} />}
  </Card>;
}
