import { useRef, useState } from 'react';
import Constants from 'expo-constants';
import Info from 'lucide-react-native/icons/info';
import RotateCcw from 'lucide-react-native/icons/rotate-ccw';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Action, Card, Copy, PrivacyLink, Row, SaveStatus, Screen, Toggle, s } from '@/src/components/ui/Layout';
import { confirmSave } from '@/src/services/Haptics';
import { useSettings } from '@/src/context/SettingsContext';
import { useTheme } from '@/src/theme/theme';
import { enableNotifications, supportsNotifications } from '@/src/services/NotificationService';
import type { SkinType } from '@/src/types';

function Choice<T extends string>({ title, values, selected, change }: {
  title: string; values: [T, string][]; selected: T; change: (value: T) => void;
}) {
  const { fontScale } = useWindowDimensions();
  return <View style={s.column}>
    <Copy tone="label">{title}</Copy>
    <View style={s.wrap}>
      {values.map(([value, label]) => <Action key={value} label={label} selected={selected === value}
        style={fontScale > 1.35 ? styles.largeChoice : styles.choice} onPress={() => change(value)} />)}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  choice: { flexGrow: 1, flexBasis: '30%', minWidth: 76, paddingHorizontal: 8 },
  largeChoice: { width: '100%' },
});

function ResetSettings() {
  const { t } = useTranslation();
  const { resetPreferences } = useSettings();
  const { setThemeMode, setHighContrast } = useTheme();
  const [phase, setPhase] = useState<'idle' | 'confirm' | 'saving' | 'saved' | 'error'>('idle');
  const writing = useRef(false);
  async function reset() {
    if (writing.current) return;
    writing.current = true;
    setPhase('saving');
    try {
      await resetPreferences();
      await Promise.all([setThemeMode('system'), setHighContrast(false)]);
      setPhase('saved');
      confirmSave();
    } catch {
      setPhase('error');
    } finally {
      writing.current = false;
    }
  }
  const saving = phase === 'saving';
  if (phase === 'confirm' || saving) return <>
    <Copy>{t('settings.resetConfirmMessage')}</Copy>
    <Action primary label={t('settings.resetConfirm')} disabled={saving} onPress={reset} />
    <Action label={t('common.cancel')} disabled={saving} onPress={() => setPhase('idle')} />
    {saving && <SaveStatus saving />}
  </>;
  return <>
    <Action label={t('settings.reset')} icon={RotateCcw} onPress={() => setPhase('confirm')} />
    {phase !== 'idle' && <SaveStatus saving={false} message={t(phase === 'saved' ? 'settings.resetSaved' : 'settings.resetError')} />}
  </>;
}

export default function Settings() {
  const { t } = useTranslation();
  const { preferences: p, updatePreference: set, saveFailed, restoreFailed, retryRestore } = useSettings();
  const { themeMode, setThemeMode, highContrast, setHighContrast } = useTheme();
  const [denied, setDenied] = useState(false);
  const skins: SkinType[] = ['very-fair', 'fair', 'medium', 'olive', 'brown', 'black'];
  async function notifications(on: boolean) {
    const allowed = on && await enableNotifications().catch(() => false);
    setDenied(on && !allowed);
    await set('notificationsEnabled', allowed);
  }
  if (restoreFailed) return <Screen title={t('settings.title')}>
    <Card>
      <Copy>{t('ui.restoreFailed')}</Copy>
      <Action primary label={t('common.retry')} onPress={retryRestore} />
    </Card>
  </Screen>;
  return <Screen title={t('settings.title')}>
    {saveFailed && <Copy>{t('settings.saveError')}</Copy>}
    <Card>
      <Copy tone="title">{t('settings.appearance')}</Copy>
      <Choice title={t('settings.theme')} selected={themeMode} change={setThemeMode}
        values={[[ 'system', t('settings.themeSystem') ], [ 'light', t('settings.themeLight') ], [ 'dark', t('settings.themeDark') ]]} />
      <Toggle label={t('ui.highContrast')} value={highContrast} change={setHighContrast} />
      <Choice title={t('settings.language')} selected={p.locale} change={v => set('locale', v)}
        values={[[ 'en', 'English' ], [ 'pt-BR', 'Português' ]]} />
    </Card>
    <Card>
      <Copy tone="title">{t('settings.units')}</Copy>
      <Choice title={t('settings.temperature')} selected={p.temperatureUnit} change={v => set('temperatureUnit', v)}
        values={[[ 'celsius', '°C' ], [ 'fahrenheit', '°F' ]]} />
      <Choice title={t('settings.windSpeed')} selected={p.speedUnit} change={v => set('speedUnit', v)}
        values={[[ 'kmh', 'km/h' ], [ 'mph', 'mph' ], [ 'ms', 'm/s' ]]} />
      <Choice title={t('settings.pressure')} selected={p.pressureUnit} change={v => set('pressureUnit', v)}
        values={[[ 'hPa', 'hPa' ], [ 'inHg', 'inHg' ], [ 'mmHg', 'mmHg' ]]} />
      <Choice title={t('settings.timeFormat')} selected={p.timeFormat} change={v => set('timeFormat', v)}
        values={[[ 'system', t('settings.timeFormatSystem') ], [ '12h', t('settings.timeFormat12') ], [ '24h', t('settings.timeFormat24') ]]} />
    </Card>
    <Card>
      <Copy tone="title">{t('ui.skin')}</Copy>
      <Choice title={t('settings.skinType')} selected={p.skinType} change={v => set('skinType', v)}
        values={skins.map(key => [key, t('skinTypes.' + (key === 'very-fair' ? 'veryFair' : key))])} />
    </Card>
    <Card>
      <Copy tone="title">{t('ui.inbox')}</Copy>
      <Toggle label={t('settings.uvAlerts')} value={p.uvAlerts} change={v => set('uvAlerts', v)} />
      <Toggle label={t('ui.alerts')} value={p.weatherAlerts} change={v => set('weatherAlerts', v)} />
      {supportsNotifications && <Toggle label={t('ui.reminders')} value={p.notificationsEnabled} change={notifications} />}
      {denied && <Copy>{t('ui.noNotification')}</Copy>}
    </Card>
    <Card>
      <Row title={t('settings.about')} description={t('settings.versionLabel', { version: Constants.expoConfig?.version })} to="/modal" icon={Info} />
      <PrivacyLink />
      <ResetSettings />
    </Card>
  </Screen>;
}
