/**
 * UV index utilities and SPF calculations
 */

import type { SkinType, UVLevel } from '@/src/types';
import en from '@/src/i18n/en.json';
import pt from '@/src/i18n/pt-BR.json';

export const UV_GRADIENT = ['#30D158', '#FFD60A', '#FF9F0A', '#FF453A', '#BF5AF2'] as const;

/**
 * Calculate UV level from UV index value
 */
export function calculateUVLevel(uvIndex: number): UVLevel {
  const value = Math.round(uvIndex);
  if (!Number.isFinite(value) || uvIndex < 0) throw new RangeError('Invalid UV index');
  if (value < 3) return 'low';
  if (value < 6) return 'moderate';
  if (value < 8) return 'high';
  if (value < 11) return 'very-high';
  return 'extreme';
}

export function getUVLevelLabel(level: UVLevel, locale = 'en'): string {
  const labels = (locale === 'pt-BR' ? pt : en).uv.levels;
  return labels[level === 'very-high' ? 'veryHigh' : level];
}

export function getSPFRecommendation(uvIndex: number, skinType: SkinType): number {
  return skinType === 'very-fair' || skinType === 'fair' || Math.round(uvIndex) >= 6 ? 50 : 30;
}
