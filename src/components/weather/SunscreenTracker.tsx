import { useRouter } from 'expo-router';
import AlarmClock from 'lucide-react-native/icons/alarm-clock';
import Check from 'lucide-react-native/icons/check';
import TimerReset from 'lucide-react-native/icons/timer-reset';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/src/context/SettingsContext';
import { useSunscreen } from '@/src/context/SunscreenContext';
import { useWeather } from '@/src/context/WeatherContext';
import { supportsNotifications } from '@/src/services/NotificationService';
import { useColors } from '@/src/theme/theme';
import { confirmTimer } from '@/src/services/Haptics';
import { Action, Card, Copy, Toggle, s } from '../ui/Layout';

export function SunscreenTracker() {
  const { t } = useTranslation();
  const timer = useSunscreen();
  const router = useRouter();
  const { uvIndex, loading } = useWeather();
  const { preferences } = useSettings();
  const colors = useColors();
  const unavailable = timer.phase === 'unavailable';
  const current = unavailable ? null : timer.currentApplication;
  const label = timer.phase === 'due' ? t('sunscreen.reapplyNeeded') : t('ui.reminder');
  return <Card>
    <View style={s.row}>
      <AlarmClock color={colors.primary} size={24} />
      <View style={s.flex}><Copy tone="title">{label}</Copy></View>
      {current && <Action label={t('sunscreen.clear')} disabled={timer.busy} onPress={timer.clear} />}
    </View>
    <View style={styles.state}>
      {unavailable ? <>
        <Copy tone="value">{t('ui.noData')}</Copy>
        <Copy tone="label">{t('ui.remindersKept')}</Copy>
      </> : current ? <>
        <Copy tone="value">{timer.phase === 'due' ? t('sunscreen.expired') : timer.remaining + ' min'}</Copy>
        <Copy tone="label">{t('sunscreen.appliedAt')} {new Date(current.appliedAt).toLocaleTimeString(preferences.locale, {
          hour: '2-digit', minute: '2-digit', hour12: preferences.timeFormat === 'system' ? undefined : preferences.timeFormat === '12h',
        })}{current.uvIndex != null ? '  ·  UV ' + current.uvIndex : ''}</Copy>
      </> : <Toggle label={t('sunscreen.swimmingMode')} disabled={timer.busy}
        value={!!timer.isSwimming} change={timer.toggleSwimming} />}
    </View>
    <View style={styles.guidance}>
      <Copy tone="label">{t(timer.isSwimming ? 'ui.swimming' : 'ui.label')}</Copy>
    </View>
    {timer.failed && <Copy>{t('ui.saveFailed')}</Copy>}
    {timer.notificationFailed && <Copy>{t('ui.noNotification')}</Copy>}
    {unavailable ? <Action primary icon={TimerReset} label={t('common.retry')} onPress={timer.retryRestore} /> :
      <Action primary label={t(current ? 'sunscreen.reapply' : 'sunscreen.apply')}
        disabled={timer.busy} onPress={async () => {
          if (await timer.apply()) confirmTimer();
        }} icon={current ? TimerReset : Check} />}
    {!loading && !uvIndex && <Copy>{t('ui.genericTimer')}</Copy>}
    {!supportsNotifications ? <Copy tone="small">{t('ui.webTimer')}</Copy> :
      !unavailable && !preferences.notificationsEnabled && <Action label={t('ui.enableReminder')} onPress={() => router.push('/settings')} />}
  </Card>;
}

const styles = StyleSheet.create({
  guidance: { minHeight: 60 },
  state: { minHeight: 64, justifyContent: 'center', gap: 4 },
});
