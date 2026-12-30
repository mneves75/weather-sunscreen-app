import type { AlertRule, AlertRuleCondition, Message, UserPreferences, WeatherData } from '@/src/types';
import { getSPFRecommendation } from '@/src/utils/uv';

import en from '@/src/i18n/en.json';
import pt from '@/src/i18n/pt-BR.json';

// Names are persisted in pre-1.4 rule sets. Keep them stable across language changes.
const definitions = [
  ['high', 'High UV Alert', 'current', 'gte', 8, 'warning', '/uv', 180],
  ['extreme', 'Extreme UV Alert', 'current', 'gte', 11, 'critical', '/uv', 120],
  ['heat', 'High Temperature Warning', 'temperature', 'gte', 35, 'warning', '/weather', 240],
  ['cold', 'Freezing Temperature Warning', 'temperature', 'lte', 0, 'warning', '/weather', 240],
  ['rain', 'Rain Alert', 'precipitationProbability', 'gte', 70, 'info', '/forecast', 360],
  ['wind', 'High Wind Warning', 'windSpeed', 'gte', 50, 'warning', '/weather', 180],
  ['fog', 'Poor Visibility Warning', 'visibility', 'lt', 1000, 'warning', '/weather', 180],
] as const;

export const defaultRules: AlertRule[] = definitions.map(
  ([key, name, field, operator, value, severity, actionUrl, cooldownMinutes], index) => ({
    name, id: 'weather-' + index, enabled: true, type: actionUrl === '/uv' ? 'uv' : 'weather',
    conditions: [{ field, operator, value }], cooldownMinutes,
    message: { ...en.alertText[key], severity, actionUrl },
  }),
);

function matches(condition: AlertRuleCondition, values: Record<string, string | number | undefined>) {
  const actual = values[condition.field];
  if (actual === undefined) return false;
  const expected = condition.value;
  switch (condition.operator) {
    case 'eq': return actual === expected;
    case 'neq': return actual !== expected;
    case 'gt': return Number(actual) > Number(expected);
    case 'gte': return Number(actual) >= Number(expected);
    case 'lt': return Number(actual) < Number(expected);
    case 'lte': return Number(actual) <= Number(expected);
  }
}

export function evaluateAlerts(rules: AlertRule[], weather: WeatherData, rain: number | undefined,
  preferences: UserPreferences, previous: Message[], now = Date.now()) {
  const uv = weather.uvIndex;
  const values: Record<string, string | number | undefined> = {
    ...weather.current, condition: weather.current.condition.main, precipitationProbability: rain,
    current: uv?.value, value: uv?.value, level: uv?.level, riskLevel: uv?.level, peakTime: uv?.peakTime,
    spf: uv && getSPFRecommendation(uv.value, preferences.skinType),
  };
  const interpolate = (template: string) => template.replace(/\{\{(\w+)\}\}/g, (_, key) => String(values[key] ?? '—'));
  const messages: Message[] = [];
  const next = rules.map(rule => {
    if (!rule.enabled || !rule.conditions?.length) return rule;
    if (rule.type === 'uv' ? !uv || !preferences.uvAlerts : !preferences.weatherAlerts) return rule;
    if (rule.name === 'High UV Alert' && uv && uv.value >= 11) return rule;
    const last = previous.find(item => item.data?.ruleId === rule.id)?.timestamp ?? 0;
    if (now - Math.max(last, rule.lastTriggered ?? 0) < rule.cooldownMinutes * 60000) return rule;
    const match = (item: AlertRuleCondition) => matches(item, values);
    if (!(rule.conditionLogic === 'or' ? rule.conditions.some(match) : rule.conditions.every(match))) return rule;

    const key = definitions.find(([, name]) => name === rule.name)?.[0];
    const text = key ? (preferences.locale === 'pt-BR' ? pt : en).alertText[key] : rule.message;
    messages.push({
      ...rule.message, id: rule.id + '-' + now, timestamp: now, isRead: false,
      title: interpolate(text.title), body: interpolate(text.body), actionLabel: text.actionLabel,
      language: preferences.locale, expiresAt: now + 30 * 86400000,
      category: rule.type === 'uv' ? 'uv-alert' : 'weather-alert',
      data: { ruleId: rule.id, ruleName: rule.name, precipitationProbability: rain, uvIndex: uv?.value },
    });
    return { ...rule, lastTriggered: now };
  });
  return { rules: next, messages };
}
