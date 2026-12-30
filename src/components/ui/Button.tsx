/**
 * Modern Button component with 5 variants, animations, and haptic feedback
 * Following 2025 mobile design trends
 */

import React from 'react';
import {
  TouchableOpacity,
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Platform,
  GestureResponderEvent,
  ViewStyle,
  TextStyle,
} from 'react-native';
import type { LinearGradientProps } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useColors, useThemeTokens } from '@/src/theme';
import { hasExpoLinearGradient } from '@/src/utils/nativeAvailability';

type LinearGradientComponent = React.ComponentType<LinearGradientProps> | null;

let cachedLinearGradient: LinearGradientComponent | undefined;

function getLinearGradient(): LinearGradientComponent {
  if (cachedLinearGradient !== undefined) {
    return cachedLinearGradient;
  }

  if (!hasExpoLinearGradient()) {
    cachedLinearGradient = null;
    return cachedLinearGradient;
  }

  try {
    const { LinearGradient } = require('expo-linear-gradient');
    cachedLinearGradient = LinearGradient as LinearGradientComponent;
  } catch (error) {
    if (__DEV__) {
      console.warn('[Button] expo-linear-gradient unavailable, falling back to solid background.', error);
    }
    cachedLinearGradient = null;
  }

  return cachedLinearGradient;
}

export type ButtonVariant = 'filled' | 'tonal' | 'outlined' | 'text' | 'elevated';
export type ButtonSize = 'small' | 'medium' | 'large';

interface ButtonProps {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  haptic?: boolean;
  fullWidth?: boolean;
  onPress?: (event: GestureResponderEvent) => void;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export function Button({
  title,
  variant = 'filled',
  size = 'medium',
  icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  haptic = false,
  fullWidth = false,
  onPress,
  style,
  textStyle,
}: ButtonProps) {
  const colors = useColors();
  const { shadow } = useThemeTokens();

  // Haptic feedback on press
  const handlePress = (event: GestureResponderEvent) => {
    if (haptic && !disabled && !loading) {
      if (Platform.OS === 'ios') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else if (Platform.OS === 'android') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    }
    onPress?.(event);
  };

  // Variant styles
  const getVariantStyles = (): {
    containerStyle: ViewStyle;
    textColor: string;
    useGradient?: boolean;
    gradientColors?: string[];
  } => {
    switch (variant) {
      case 'filled':
        return {
          containerStyle: {
            backgroundColor: colors.primary,
          },
          textColor: colors.onPrimary,
          useGradient: true,
          gradientColors: [colors.primary, colors.primaryDark],
        };

      case 'tonal':
        return {
          containerStyle: {
            backgroundColor: colors.primaryContainer,
          },
          textColor: colors.onPrimaryContainer,
        };

      case 'outlined':
        return {
          containerStyle: {
            // Transparent background allows outlined buttons to work on any surface
            // Border and text colors adapt to theme (light/dark mode)
            backgroundColor: 'transparent',
            borderWidth: 2,
            borderColor: colors.outline,
          },
          textColor: colors.primary,
        };

      case 'text':
        return {
          containerStyle: {
            backgroundColor: 'transparent',
          },
          textColor: colors.primary,
        };

      case 'elevated':
        return {
          containerStyle: {
            backgroundColor: colors.surface,
            ...shadow.lg,
          },
          textColor: colors.primary,
        };

      default:
        return {
          containerStyle: {
            backgroundColor: colors.primary,
          },
          textColor: colors.onPrimary,
        };
    }
  };

  const sizeConfig = {
    small: { height: 48, fontSize: 14, paddingHorizontal: 16 },
    medium: { height: 48, fontSize: 16, paddingHorizontal: 24 },
    large: { height: 56, fontSize: 18, paddingHorizontal: 32 },
  }[size];

  const variantStyles = getVariantStyles();
  const LinearGradient = getLinearGradient();
  const shouldUseGradient = Boolean(
    variantStyles.useGradient &&
    LinearGradient &&
    variantStyles.gradientColors &&
    variantStyles.gradientColors.length >= 2,
  );

  const [showSpinner, setShowSpinner] = React.useState(false);
  React.useEffect(() => {
    if (!loading) {
      setShowSpinner(false);
      return;
    }
    const timer = setTimeout(() => setShowSpinner(true), 175);
    return () => clearTimeout(timer);
  }, [loading]);

  const buttonContent = (
    <>
      {loading && showSpinner && <ActivityIndicator style={styles.spinner} color={variantStyles.textColor} />}
      <View style={[styles.buttonContent, loading && showSpinner && styles.hidden]}>
        {icon && iconPosition === 'left' && (
          <View style={styles.iconLeft}>{icon}</View>
        )}

        <Text
          style={[
            styles.buttonText,
            {
              color: variantStyles.textColor,
              fontSize: sizeConfig.fontSize,
              fontWeight: '600',
              letterSpacing: 0.5,
            },
            textStyle,
          ]}
        >
          {title}
        </Text>

        {icon && iconPosition === 'right' && (
          <View style={styles.iconRight}>{icon}</View>
        )}
      </View>
    </>
  );

  const buttonStyle = [
    styles.button,
    {
      height: sizeConfig.height,
      paddingHorizontal: sizeConfig.paddingHorizontal,
      borderRadius: sizeConfig.height / 2, // Perfect pill shape
      opacity: disabled ? 0.5 : 1,
    },
    shouldUseGradient ? {} : variantStyles.containerStyle,
    fullWidth && styles.fullWidth,
    style,
  ];

  return (
    <View style={fullWidth && styles.fullWidth}>
      <TouchableOpacity
        disabled={disabled || loading}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled: disabled || loading, busy: loading }}
        activeOpacity={0.8}
        style={styles.touchable}
      >
        {shouldUseGradient && LinearGradient ? (
          <LinearGradient
            colors={variantStyles.gradientColors as [string, string, ...string[]]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={buttonStyle}
          >
            {buttonContent}
          </LinearGradient>
        ) : (
          <View style={buttonStyle}>{buttonContent}</View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { opacity: 0 },
  spinner: { position: 'absolute' },
  touchable: {
    overflow: 'hidden',
  },
  button: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    textAlign: 'center',
  },
  iconLeft: {
    marginRight: 8,
  },
  iconRight: {
    marginLeft: 8,
  },
  fullWidth: {
    width: '100%',
  },
});
