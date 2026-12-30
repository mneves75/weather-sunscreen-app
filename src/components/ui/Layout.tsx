import { type Href, useRouter } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import LocateFixed from 'lucide-react-native/icons/locate-fixed';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Sun from 'lucide-react-native/icons/sun';
import { type LucideIcon } from 'lucide-react-native';
import React, { type PropsWithChildren, type ReactNode, useEffect, useState } from 'react';
import { AccessibilityInfo, ActivityIndicator, Linking, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useWeather } from '@/src/context/WeatherContext';
import { useColors, useTheme } from '@/src/theme/theme';

export function Copy({ children, tone = 'body', invert = false, numeric = false }: PropsWithChildren<{
  tone?: 'body' | 'label' | 'title' | 'headline' | 'value' | 'small' | 'accent'; invert?: boolean; numeric?: boolean;
}>) {
  const colors = useColors();
  const color = invert ? '#fff' : tone === 'label' || tone === 'small' ? colors.onSurfaceVariant :
    tone === 'accent' ? colors.primary : colors.onSurface;
  return <Text accessibilityRole={tone === 'headline' || tone === 'title' ? 'header' : undefined}
    dynamicTypeRamp={Platform.OS === 'ios' && tone === 'headline' ? 'largeTitle' : undefined}
    style={[s.copy, s[tone], numeric && s.numeric, { color }]}>{children}</Text>;
}

function PendingSave() {
  const [slow, setSlow] = useState(false);
  const { t } = useTranslation();
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 175);
    return () => clearTimeout(timer);
  }, []);
  return slow ? <ActivityIndicator accessible accessibilityRole="progressbar" accessibilityLabel={t('common.loading')} /> : null;
}

export function SaveStatus({ saving, message, hint, children }: PropsWithChildren<{ saving: boolean; message?: string; hint?: string }>) {
  const colors = useColors();
  useEffect(() => {
    if (message && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
  return <View style={s.row}>
    {saving && <PendingSave />}
    <Text accessibilityLiveRegion="polite" style={[s.flex, s.small, { color: colors.onSurfaceVariant }]}>{message ?? hint}</Text>
    {children}
  </View>;
}

export function ExternalLink({ label, url }: { label: string; url: string }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);
  return <>
    <Action label={label} onPress={() => {
      setFailed(false);
      void Linking.openURL(url).catch(() => setFailed(true));
    }} />
    {failed && <Copy>{t('settings.linkError')}</Copy>}
  </>;
}

export function PrivacyLink() {
  const { t } = useTranslation();
  return <ExternalLink label={t('settings.privacy')}
    url="https://github.com/mneves75/weather-sunscreen-app/blob/main/assets/app_store/common/privacy-policy.md" />;
}

export function Action({ label, onPress, icon: Icon, primary, compact, disabled, selected, style }: {
  label: string; onPress: () => void; icon?: LucideIcon; primary?: boolean; compact?: boolean;
  disabled?: boolean; selected?: boolean; style?: ViewStyle;
}) {
  const { colors, isDark } = useTheme();
  const filled = primary || selected;
  const color = filled ? isDark ? '#062521' : '#fff' : colors.primary;
  return <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{ disabled, selected }}
    style={({ pressed }) => [s.action, compact && s.compact, style,
      { backgroundColor: filled ? colors.primary : colors.surfaceVariant }, pressed && s.pressed, disabled && s.disabled]}>
    {Icon && <Icon size={21} color={color} />}
    {!compact && <Text style={[s.button, primary && s.primaryLabel, style && s.stableLabel, { color }]}>{label}</Text>}
  </Pressable>;
}

export function Toggle({ label, value, change, disabled }: {
  label: string; value: boolean; change: (on: boolean) => void; disabled?: boolean;
}) {
  const colors = useColors();
  return <View style={s.switchRow}>
    <Pressable accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
      focusable={false} disabled={disabled} onPress={() => change(!value)} style={s.switchLabel}>
      <Copy>{label}</Copy>
    </Pressable>
    <Switch accessibilityLabel={label} value={value} disabled={disabled} onValueChange={change}
      trackColor={{ true: colors.primary, false: colors.onSurfaceVariant }} hitSlop={14} style={s.switch} />
  </View>;
}

export function Card({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) {
  const { colors, highContrast } = useTheme();
  return <View style={[s.card, { backgroundColor: colors.surface,
    borderColor: highContrast ? colors.onSurface : colors.outlineVariant }, style]}>{children}</View>;
}

export function Placeholder() {
  const colors = useColors();
  return <View style={[s.placeholder, { backgroundColor: colors.surfaceVariant }]} />;
}

export function Row({ title, value, to, icon: Icon, pending, description }: {
  title: string; value?: string; to?: Href; icon?: LucideIcon; pending?: boolean; description?: string;
}) {
  const colors = useColors();
  const router = useRouter();
  const content = <>
    {Icon && <Icon color={colors.primary} size={21} />}
    <View style={s.flex}>
      <Copy>{title}</Copy>
      {description !== undefined && <Copy tone="small">{description || ' '}</Copy>}
    </View>
    {pending ? <Placeholder /> : value && <Copy tone="accent" numeric={!to}>{value}</Copy>}
    {to && <ChevronRight color={colors.primary} size={19} />}
  </>;
  return to ? <Pressable accessibilityRole="link" accessibilityLabel={title} onPress={() => router.push(to)}
    style={({ pressed }) => [s.row, pressed && s.pressed]}>{content}</Pressable> : <View style={s.row}>{content}</View>;
}

type PageProps = PropsWithChildren<{
  title: string; back?: boolean; extra?: ReactNode; list?: boolean;
}>;

function Page({ title, children, back, extra, list, refreshControl }: PageProps & {
  refreshControl?: React.ReactElement<React.ComponentProps<typeof RefreshControl>>;
}) {
  const router = useRouter();
  const { t } = useTranslation();
  const colors = useColors();
  const goBack = () => router.canGoBack() ? router.back() : router.replace('/');
  const content = <>
    <View style={s.header}>
      {back && <Action label={t('common.back')} onPress={goBack} icon={ArrowLeft} compact />}
      <View style={s.flex}><Copy tone="headline">{title}</Copy></View>
      {extra}
    </View>
    {children}
  </>;
  return <SafeAreaView edges={['left', 'top', 'right']} style={[s.flex, { backgroundColor: colors.background }]}>
    {list ? <View style={[s.page, s.flex]}>{content}</View> :
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled" refreshControl={refreshControl}>
        {content}
      </ScrollView>}
  </SafeAreaView>;
}

type ScreenProps = PageProps & { weather?: boolean; fallback?: ReactNode };

export function Screen(props: ScreenProps) {
  return props.weather ? <WeatherPage {...props} /> : <Page {...props} />;
}

function LocationStatus({ openSettings }: { openSettings?: () => void }) {
  const { t } = useTranslation();
  const { position } = useWeather();
  const { width, fontScale } = useWindowDimensions();
  const stackLocation = fontScale > 1.35 || width < 360;
  return <View style={stackLocation ? s.column : s.status}>
    <View style={!stackLocation && s.flex}>
      <Copy tone="small">{t(position.saved ? 'ui.saved' : 'ui.current')}</Copy>
      {!!position.place?.city && <Copy tone="accent">{position.place.city}</Copy>}
    </View>
    <Action label={t(openSettings ? 'location.openSettings' : 'ui.useLocation')}
      onPress={openSettings ?? position.locate}
      icon={LocateFixed} style={stackLocation ? undefined : s.locate}
      disabled={position.phase === 'requesting'} />
  </View>;
}

function WeatherPage({ extra, children, list, fallback, title, back }: ScreenProps) {
  const { t } = useTranslation();
  const colors = useColors();
  const { position, loading, source, refresh, weatherData } = useWeather();
  const available = !!position.place;
  const refreshNow = () => void refresh();
  const retry = available ? refreshNow : position.locate;
  const blocked = !weatherData && !loading;
  const stale = source === 'stale';
  const openSettings = position.phase === 'denied' && Platform.OS !== 'web' ? () => void Linking.openSettings() : undefined;
  const controls = <>{extra}<Action label={t('home.refreshWeather')} icon={RefreshCw}
    compact disabled={loading} onPress={retry} /></>;
  return <Page title={title} back={back} extra={controls} list={list && !blocked}
    refreshControl={available ? <RefreshControl refreshing={loading && !!weatherData} onRefresh={refreshNow} /> : undefined}>
    {stale && !loading && <Copy>{t('ui.stale')}</Copy>}
    {available && <LocationStatus openSettings={openSettings} />}
    {blocked ? <>
      <Card style={s.welcome}>
        <Sun size={48} color={colors.primary} />
        <Copy tone="title">{t(available ? 'ui.offline' : position.phase === 'unavailable' ? 'location.errorMessage' : 'ui.locate')}</Copy>
        {!available && <Copy>{t('ui.privacy')}</Copy>}
        <Action primary label={t(available ? 'common.retry' : 'location.allowLocation')} onPress={retry} icon={available ? RefreshCw : LocateFixed} />
        {openSettings && !available && <Action label={t('location.openSettings')} onPress={openSettings} />}
      </Card>
      {fallback}
    </> : children}
  </Page>;
}

export const s = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  page: { width: '100%', maxWidth: 860, alignSelf: 'center', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 32, gap: 14 },
  header: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 },
  card: { padding: 18, gap: 12, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  wrap: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  column: { gap: 12 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48 },
  switchLabel: { flex: 1, minHeight: 48, justifyContent: 'center' },
  switch: Platform.select({ web: { width: 48, height: 24 }, default: {} }),
  status: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  placeholder: { width: 76, height: 14, borderRadius: 6 },
  locate: { width: '52%', maxWidth: 220, paddingHorizontal: 8, minHeight: 50 },
  stableLabel: { flex: 1 },
  primaryLabel: { minWidth: 144, textAlign: 'left' },
  numeric: { minWidth: '46%', textAlign: 'right' },
  copy: { flexShrink: 1, fontVariant: ['tabular-nums'] },
  body: { fontSize: 16, lineHeight: 23 },
  label: { fontSize: 14, fontWeight: '500', lineHeight: 20 },
  small: { fontSize: 13, lineHeight: 18 },
  accent: { fontSize: 16, fontWeight: '600', lineHeight: 22 },
  title: { fontSize: 20, fontWeight: '600', lineHeight: 26, letterSpacing: -0.45 },
  headline: { fontSize: 29, fontWeight: '700', lineHeight: 35, letterSpacing: -0.9 },
  value: { fontSize: 32, fontWeight: '600', lineHeight: 40, letterSpacing: -1 },
  action: { flexDirection: 'row', gap: 8, minHeight: 48, minWidth: 48, paddingHorizontal: 16, flexShrink: 1, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  button: { fontSize: 15, lineHeight: 21, fontWeight: '600', flexShrink: 1, textAlign: 'center' },
  compact: { width: 48, paddingHorizontal: 0 },
  pressed: { opacity: 0.68 },
  disabled: { opacity: 0.53 },
  welcome: { gap: 20, marginTop: 16, padding: 26 },
});
