import { type Href, useRouter } from 'expo-router';
import ArrowLeft from 'lucide-react-native/icons/arrow-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import LocateFixed from 'lucide-react-native/icons/locate-fixed';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import Sun from 'lucide-react-native/icons/sun';
import { type LucideIcon } from 'lucide-react-native';
import React, { type PropsWithChildren, type ReactNode } from 'react';
import { Linking, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useWeather } from '@/src/context/WeatherContext';
import { useColors, useTheme } from '@/src/theme/theme';

export function Copy({ children, tone = 'body', invert = false }: PropsWithChildren<{
  tone?: 'body' | 'label' | 'title' | 'headline' | 'value' | 'small' | 'accent'; invert?: boolean;
}>) {
  const colors = useColors();
  const color = invert ? '#fff' : tone === 'label' || tone === 'small' ? colors.onSurfaceVariant :
    tone === 'accent' ? colors.primary : colors.onSurface;
  return <Text accessibilityRole={tone === 'headline' || tone === 'title' ? 'header' : undefined}
    style={[s.copy, s[tone], { color }]}>{children}</Text>;
}

export function Action({ label, onPress, icon: Icon, primary, compact, disabled, selected }: {
  label: string; onPress: () => void; icon?: LucideIcon; primary?: boolean; compact?: boolean;
  disabled?: boolean; selected?: boolean;
}) {
  const { colors, isDark } = useTheme();
  const filled = primary || selected;
  const color = filled ? isDark ? '#062521' : '#fff' : colors.primary;
  return <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{ disabled, selected }}
    style={({ pressed }) => [s.action, compact && s.compact,
      { backgroundColor: filled ? colors.primary : colors.surfaceVariant }, pressed && s.pressed, disabled && s.disabled]}>
    {Icon && <Icon size={21} color={color} />}
    {!compact && <Text style={[s.button, { color }]}>{label}</Text>}
  </Pressable>;
}

export function Card({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) {
  const { colors, highContrast } = useTheme();
  return <View style={[s.card, { backgroundColor: colors.surface,
    borderColor: highContrast ? colors.onSurface : colors.outlineVariant }, style]}>{children}</View>;
}

export function Row({ title, value, to, icon: Icon }: {
  title: string; value?: string; to?: Href; icon?: LucideIcon;
}) {
  const colors = useColors();
  const router = useRouter();
  const content = <>
    {Icon && <Icon color={colors.primary} size={21} />}
    <View style={s.flex}><Copy>{title}</Copy></View>
    {value && <Copy tone="accent">{value}</Copy>}
    {to && <ChevronRight color={colors.primary} size={19} />}
  </>;
  return to ? <Pressable accessibilityRole="link" accessibilityLabel={title} onPress={() => router.push(to)}
    style={({ pressed }) => [s.row, pressed && s.pressed]}>{content}</Pressable> : <View style={s.row}>{content}</View>;
}

export function Screen({ title, children, back, weather, extra, list, fallback }: PropsWithChildren<{
  title: string; back?: boolean; weather?: boolean; fallback?: ReactNode; extra?: ReactNode; list?: boolean;
}>) {
  const router = useRouter();
  const { t } = useTranslation();
  const { position, loading, source, refresh, weatherData } = useWeather();
  const colors = useColors();
  const available = !!position.place;
  const goBack = () => router.canGoBack() ? router.back() : router.replace('/');
  const refreshNow = () => void refresh();
  const retry = available ? refreshNow : position.locate;
  const permission = position.phase === 'denied' && Platform.OS !== 'web';
  const header = <View style={s.header}>
    {back && <Action label={t('common.back')} onPress={goBack} icon={ArrowLeft} compact />}
    <View style={s.flex}><Copy tone="headline">{title}</Copy></View>
    {extra}
    {weather && <Action label={t('home.refreshWeather')} icon={RefreshCw} compact disabled={loading} onPress={retry} />}
  </View>;
  const blocked = weather && !weatherData && !loading;
  const body = blocked ?
    <><Card style={s.welcome}>
      <Sun size={48} color={colors.primary} />
      <Copy tone="title">{t(available ? 'ui.offline' : position.phase === 'unavailable' ? 'location.errorMessage' : 'ui.locate')}</Copy>
      {!available && <Copy>{t('ui.privacy')}</Copy>}
      <Action primary label={t(available ? 'common.retry' : 'location.allowLocation')} onPress={retry} icon={available ? RefreshCw : LocateFixed} />
      {permission && <Action label={t('location.openSettings')} onPress={() => void Linking.openSettings()} />}
    </Card>{fallback}</> : children;
  const status = weather && (source === 'stale' || position.saved) && <View style={s.status}>
    {source === 'stale' && <Copy>{t('ui.stale')}</Copy>}
    {position.saved && <Row title={t('ui.saved')} value={position.place?.city} />}
    <Action label={t(position.saved ? 'ui.useLocation' : 'common.retry')} onPress={position.saved ? position.locate : refreshNow} icon={LocateFixed} />
  </View>;
  return <SafeAreaView edges={['left', 'top', 'right']} style={[s.flex, { backgroundColor: colors.background }]}>
    {list && !blocked ? <View style={[s.page, s.flex]}>{header}{status}{body}</View> :
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled"
        refreshControl={weather && available ? <RefreshControl refreshing={loading && !!weatherData} onRefresh={refreshNow} /> : undefined}>
        {header}{status}{body}
      </ScrollView>}
  </SafeAreaView>;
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
  status: { gap: 6 },
  copy: { flexShrink: 1, fontVariant: ['tabular-nums'] },
  body: { fontSize: 16, lineHeight: 23 },
  label: { fontSize: 14, fontWeight: '500', lineHeight: 20 },
  small: { fontSize: 13, lineHeight: 18 },
  accent: { fontSize: 16, fontWeight: '600', lineHeight: 22 },
  title: { fontSize: 20, fontWeight: '600', lineHeight: 26, letterSpacing: -0.45 },
  headline: { fontSize: 29, fontWeight: '700', lineHeight: 35, letterSpacing: -0.9 },
  value: { fontSize: 32, fontWeight: '600', lineHeight: 40, letterSpacing: -1 },
  action: { flexDirection: 'row', gap: 8, minHeight: 48, paddingHorizontal: 16, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  button: { fontSize: 15, lineHeight: 21, fontWeight: '600', flexShrink: 1, textAlign: 'center' },
  compact: { width: 48, paddingHorizontal: 0 },
  pressed: { opacity: 0.68 },
  disabled: { opacity: 0.53 },
  welcome: { gap: 20, marginTop: 16, padding: 26 },
});
