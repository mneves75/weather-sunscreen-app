/**
 * Central app providers wrapper
 * Combines all global providers (Theme, i18n, etc.)
 */

import { MessagesProvider } from '@/src/context/MessagesContext';
import { SettingsProvider, useSettings } from '@/src/context/SettingsContext';
import { SunscreenProvider } from '@/src/context/SunscreenContext';
import { WeatherProvider } from '@/src/context/WeatherContext';
import i18n from '@/src/i18n';
import React from 'react';
import { I18nextProvider } from 'react-i18next';
import { GlassEffectProvider } from '@/src/components/glass/GlassEffectProvider';
import { ThemeProvider } from './theme';

interface AppProvidersProps {
  children: React.ReactNode;
}

function Restored({ children }: AppProvidersProps) {
  const { isLoading } = useSettings();
  return isLoading ? null : children;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <SettingsProvider>
          <WeatherProvider>
            <MessagesProvider>
              <SunscreenProvider>
                <GlassEffectProvider><Restored>{children}</Restored></GlassEffectProvider>
              </SunscreenProvider>
            </MessagesProvider>
          </WeatherProvider>
        </SettingsProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}
