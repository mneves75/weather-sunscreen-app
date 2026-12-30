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
import { confirmSave } from '@/src/services/Haptics';
import { Action, Card, Copy, SaveStatus, Toggle, s } from '../ui/Layout';

function TimerFeedback() {
  const { t } = useTranslation();
  const timer = useSunscreen();
  const { loading, weatherData, refresh } = useWeather();
  const missing = !timer.canApply && !loading && timer.phase !== 'unavailable';
  const message = timer.result && !timer.saving ? t('sunscreen.' + timer.result) : undefined;
  return <SaveStatus saving={timer.saving} message={message} hint={supportsNotifications ? undefined : t('ui.webTimer')}>
    {timer.undo ? <Action label={t('sunscreen.undo')} disabled={timer.busy} onPress={timer.undo} /> :
      missing && weatherData && <Action label={t('common.retry')} onPress={() => void refresh()} />}
  </SaveStatus>;
}

export function SunscreenTracker() {
  const { t } = useTranslation();
  const timer = useSunscreen();
  const router = useRouter();
  const { loading } = useWeather();
  const { preferences } = useSettings();
  const colors = useColors();
  const unavailable = timer.phase === 'unavailable';
  const current = unavailable ? null : timer.currentApplication;
  const label = timer.phase === 'due' ? t('sunscreen.reapplyNeeded') : t('ui.reminder');
  return <Card>
    <View style={styles.heading}>
      <AlarmClock color={colors.primary} size={24} />
      <View style={s.flex}><Copy tone="title">{label}</Copy></View>
      {current && <Action style={styles.clear} label={t('sunscreen.clear')} disabled={timer.busy} onPress={timer.clear} />}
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
      <Copy tone="label">{t(!unavailable && !loading && !timer.canApply ? 'ui.needsUV' :
        timer.isSwimming ? 'ui.swimming' : 'ui.label')}</Copy>
    </View>
    {timer.notificationFailed && <Copy>{t('ui.noNotification')}</Copy>}
    {unavailable ? <Action primary icon={TimerReset} label={t('common.retry')} onPress={timer.retryRestore} /> :
      <Action primary label={t(current ? 'sunscreen.reapply' : 'sunscreen.apply')}
        disabled={timer.busy || !timer.canApply} onPress={() => {
          void timer.apply().then(saved => { if (saved) confirmSave(); });
        }} icon={current ? TimerReset : Check} />}
    <TimerFeedback />
    {supportsNotifications && !unavailable && !preferences.notificationsEnabled &&
      <Action label={t('ui.enableReminder')} onPress={() => router.push('/settings')} />}
  </Card>;
}

const styles = StyleSheet.create({
  heading: { ...s.row, minHeight: 2 * s.title.lineHeight },
  clear: { minWidth: 96, paddingHorizontal: 8 },
  guidance: { minHeight: 60 },
  state: { minHeight: 64, justifyContent: 'center', gap: 4 },
});
