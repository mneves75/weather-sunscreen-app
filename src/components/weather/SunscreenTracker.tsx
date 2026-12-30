/**
 * Sunscreen Tracker Component
 * Displays sunscreen application status and reapplication timer
 * Allows user to track when they applied sunscreen and get alerts
 */

import { useWeather } from '../../context/WeatherContext';
import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, ActivityIndicator, Platform, TouchableOpacity, StyleSheet, Text, View } from 'react-native';
import { useSunscreen } from '../../context/SunscreenContext';
import { useColors, useThemeTokens } from '../../theme/theme';
import { GlassCard } from '../glass/GlassCard';
import { useHaptics } from '../../hooks/useHaptics';

export const SunscreenTracker: React.FC = () => {
  const { t } = useTranslation();
  const { weatherData, uvIndex } = useWeather();
  const unavailable = !weatherData || weatherData.isSample || !uvIndex;
  const colors = useColors();
  const { typography, borderRadius, spacing } = useThemeTokens();
  const {
    currentApplication,
    alertActive,
    isSwimming,
    applySunscreen,
    clearApplication,
    undo,
    toggleSwimmingMode,
    timeRemaining,
    timeRemainingFormatted,
    isLoading,
  } = useSunscreen();

  const styles = useMemo(() => createStyles(typography, borderRadius, spacing), [typography, borderRadius, spacing]);
  const { trigger } = useHaptics();
  type Action = 'apply' | 'clear' | 'undo' | 'swimming';
  const [pending, setPending] = useState<Action | null>(null);
  const [slow, setSlow] = useState(false);
  const [message, setMessage] = useState('');
  const locked = useRef(false);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setSlow(true), 175);
    return () => clearTimeout(timer);
  }, [pending]);

  const run = async (action: Action, write: () => Promise<void>) => {
    if (locked.current) return;
    locked.current = true;
    setPending(action);
    let result = '';
    try {
      await write();
      if (action !== 'swimming') {
        result = action === 'undo' ? 'undone' : action === 'clear' ? 'cleared' : 'saved';
        void trigger('light');
      }
    } catch {
      result = 'saveError';
    } finally {
      setSlow(false);
      setPending(null);
      locked.current = false;
    }
    setMessage(result);
    if (result && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(t('sunscreen.' + result));
  };

  const actionProps = (action: Action, write: () => Promise<void>) => ({
    onPress: () => run(action, write),
    disabled: !!pending || (action === 'apply' && unavailable),
    activeOpacity: 0.72,
    accessibilityState: { busy: pending === action, disabled: !!pending || (action === 'apply' && unavailable) },
  });
  const apply = actionProps('apply', () => applySunscreen(isSwimming));
  const swimming = actionProps('swimming', toggleSwimmingMode);
  const spinner = (action: Action) => slow && pending === action && (
    <ActivityIndicator accessible accessibilityRole="progressbar" style={styles.spinner}
      color={action === 'apply' ? colors.onPrimary : colors.primary} />
  );
  const feedback = (
    <>
      {!!message && (
        <Text accessibilityLiveRegion="polite" style={[styles.status, {
          color: message === 'saveError' ? colors.error : colors.onSurface,
        }]}>
          {t('sunscreen.' + message)}
        </Text>
      )}
      {undo && (
        <TouchableOpacity {...actionProps('undo', undo)} accessibilityRole="button"
          accessibilityLabel={t('sunscreen.undo')} style={styles.undo}>
          <Text style={[styles.buttonText, { color: colors.primary }, slow && pending === 'undo' && styles.hidden]}>
            {t('sunscreen.undo')}
          </Text>
          {spinner('undo')}
        </TouchableOpacity>
      )}
    </>
  );

  if (isLoading) {
    return (
      <GlassCard style={styles.container}>
        <ActivityIndicator size="small" color={colors.primary} />
      </GlassCard>
    );
  }

  // No active application
  if (!currentApplication) {
    return (
      <GlassCard style={styles.container}>
        <View style={styles.header}>
          <Ionicons name="sunny" size={24} color={colors.onSurface} />
          <Text style={[styles.title, { color: colors.onSurface }]}>
            {t('sunscreen.title')}
          </Text>
        </View>

        <Text style={[styles.description, { color: colors.onSurfaceVariant }]}>
          {t('sunscreen.description')}
        </Text>

        {/* Swimming mode toggle */}
        <TouchableOpacity
          style={styles.toggleContainer}
          {...swimming}
          accessibilityRole="checkbox"
          accessibilityState={{ ...swimming.accessibilityState, checked: isSwimming }}
          accessibilityLabel={t('sunscreen.swimmingMode')}
        >
          <View
            style={[
              styles.checkbox,
              {
                backgroundColor: isSwimming
                  ? colors.primary
                  : 'transparent',
                borderColor: colors.primary,
              },
            ]}
          >
            {isSwimming && (
              <Ionicons name="checkmark" size={16} color={colors.onPrimary} />
            )}
          </View>
          <Text style={[styles.toggleLabel, { color: colors.onSurface }]}>
            {t('sunscreen.swimmingMode')}
          </Text>
          {slow && pending === 'swimming' && <ActivityIndicator color={colors.primary} />}
        </TouchableOpacity>

        {/* Apply button */}
        <TouchableOpacity
          style={[
            styles.button,
            unavailable && styles.disabled,
            {
              backgroundColor: colors.primary,
            },
          ]}
          {...apply}
          accessibilityHint={unavailable ? t(uvIndex ? 'errors.weatherData' : 'errors.uvData') : undefined}
          accessibilityRole="button"
          accessibilityLabel={t('sunscreen.apply')}
        >
          <View style={[styles.face, slow && pending === 'apply' && styles.hidden]}>
            <Ionicons name="shield-checkmark" size={20} color={colors.onPrimary} />
            <Text style={[styles.buttonText, { color: colors.onPrimary }]}>
              {t('sunscreen.apply')}
            </Text>
          </View>
          {spinner('apply')}
        </TouchableOpacity>
        {feedback}
      </GlassCard>
    );
  }

  // Active application
  const isExpired = timeRemaining === 0 || alertActive;
  const appliedDate = new Date(currentApplication.appliedAt);
  const appliedTime = appliedDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <GlassCard style={styles.container}>
      <View style={styles.header}>
        <Ionicons
          name={isExpired ? 'alert-circle' : 'shield-checkmark'}
          size={24}
          color={isExpired ? colors.warning : colors.success}
        />
        <Text style={[styles.title, { color: colors.onSurface }]}>
          {isExpired ? t('sunscreen.reapplyNeeded') : t('sunscreen.protected')}
        </Text>
      </View>

      {/* Application info */}
      <View style={styles.infoContainer}>
        <Text style={[styles.infoLabel, { color: colors.onSurfaceVariant }]}>
          {t('sunscreen.appliedAt')}
        </Text>
        <View style={[styles.timeChip, { backgroundColor: colors.primaryContainer }]}>
          <Ionicons name="time-outline" size={16} color={colors.onPrimaryContainer} />
          <Text style={[styles.infoValue, { color: colors.onPrimaryContainer, fontWeight: '700' }]}>
            {appliedTime}
          </Text>
        </View>
      </View>

      {/* Timer display */}
      <View style={[
        styles.timerContainer,
        {
          backgroundColor: isExpired
            ? colors.warningContainer
            : colors.primaryContainer,
          borderWidth: 2,
          borderColor: isExpired ? colors.warning : colors.primary,
        }
      ]}>
        <Text
          style={[
            styles.timerText,
            {
              color: isExpired ? colors.onWarningContainer : colors.onPrimaryContainer,
            },
          ]}
        >
          {isExpired ? t('sunscreen.expired') : timeRemainingFormatted}
        </Text>
        {!isExpired && (
          <Text style={[styles.timerLabel, { color: colors.onPrimaryContainer }]}>
            {t('sunscreen.remaining')}
          </Text>
        )}
      </View>

      {/* UV Index info */}
      <View style={[styles.uvContainer, { backgroundColor: colors.surfaceVariant }]}>
        <Ionicons name="sunny" size={18} color={colors.warning} />
        <Text style={[styles.uvText, { color: colors.onSurfaceVariant, fontWeight: '600' }]}>
          UV {currentApplication.uvIndex.toFixed(1)} • {currentApplication.reapplicationMinutes}min {t('sunscreen.interval')}
        </Text>
      </View>

      {/* Swimming indicator */}
      {isSwimming && (
        <View style={[styles.swimmingBadge, { backgroundColor: colors.tertiaryContainer }]}>
          <Ionicons name="water" size={16} color={colors.tertiary} />
          <Text style={[styles.swimmingText, { color: colors.onTertiaryContainer }]}>
            {t('sunscreen.swimmingActive')}
          </Text>
        </View>
      )}

      {/* Action buttons */}
      <View style={styles.buttonRow}>
        <TouchableOpacity
          style={[
            styles.secondaryButton,
            {
              borderColor: colors.outline,
            },
          ]}
          {...actionProps('clear', clearApplication)}
          accessibilityRole="button"
          accessibilityLabel={t('sunscreen.clear')}
        >
          <Text style={[styles.secondaryButtonText, { color: colors.onSurface }, slow && pending === 'clear' && styles.hidden]}>
            {t('sunscreen.clear')}
          </Text>
          {spinner('clear')}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.button,
            unavailable && styles.disabled,
            styles.reapplyButton,
            {
              backgroundColor: isExpired
                ? colors.warning
                : colors.primary,
            },
          ]}
          {...apply}
          accessibilityHint={unavailable ? t(uvIndex ? 'errors.weatherData' : 'errors.uvData') : undefined}
          accessibilityRole="button"
          accessibilityLabel={t('sunscreen.reapply')}
        >
          <View style={[styles.face, slow && pending === 'apply' && styles.hidden]}>
            <Ionicons name="refresh" size={20} color={isExpired ? colors.onWarning : colors.onPrimary} />
            <Text style={[styles.buttonText, { color: isExpired ? colors.onWarning : colors.onPrimary }]}>
              {t('sunscreen.reapply')}
            </Text>
          </View>
          {spinner('apply')}
        </TouchableOpacity>
      </View>
      {feedback}
    </GlassCard>
  );
};

// Create styles function to access theme tokens
const createStyles = (typography: any, borderRadius: any, spacing: any) => StyleSheet.create({
  spinner: { position: 'absolute' },
  face: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  hidden: { opacity: 0 },
  status: { textAlign: 'center', marginTop: spacing.xs },
  disabled: { opacity: 0.55 },
  undo: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  container: {
    padding: spacing.md,
    marginVertical: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  title: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.semibold,
  },
  description: {
    fontSize: typography.fontSize.sm,
    lineHeight: typography.fontSize.sm * typography.lineHeight.relaxed,
    marginBottom: spacing.md,
  },
  toggleContainer: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleLabel: {
    fontSize: typography.fontSize.sm,
  },
  button: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
  },
  buttonText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
  },
  infoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  infoLabel: {
    fontSize: typography.fontSize.sm,
  },
  infoValue: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  timerContainer: {
    alignItems: 'center',
    marginVertical: spacing.md,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderRadius: Math.max(0, borderRadius.lg - spacing.md - 1),
  },
  timerText: {
    fontSize: typography.fontSize['6xl'],
    fontWeight: typography.fontWeight.extrabold,
    letterSpacing: typography.letterSpacing.tightest,
  },
  timerLabel: {
    fontSize: typography.fontSize.sm,
    marginTop: 6,
    fontWeight: typography.fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: typography.letterSpacing.wide,
  },
  uvContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginBottom: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: Math.max(0, borderRadius.lg - spacing.md - 1),
  },
  uvText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
  },
  swimmingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: spacing.md,
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    alignSelf: 'center',
  },
  swimmingText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.bold,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  secondaryButton: {
    minHeight: 48,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
  },
  reapplyButton: {
    flex: 1,
  },
});

