import type { AlertRule, AlertRuleCondition, Message, UserPreferences, WeatherData } from '@/src/types';
import { getSPFRecommendation } from '@/src/utils/uv';

const defaults: Omit<AlertRule, 'id'>[] = [
  {
    name: 'High UV Alert',
    type: 'uv',
    enabled: true,
    conditions: [
      { field: 'current', operator: 'gte', value: 8 },
    ],
    message: {
      title: 'High UV Alert',
      body: 'UV index is {{current}}. {{riskLevel}}. Apply SPF {{spf}}+ sunscreen.',
      severity: 'warning',
      actionLabel: 'View Recommendations',
      actionUrl: '/uv',
    },
    cooldownMinutes: 180,
  },
  {
    name: 'Extreme UV Alert',
    type: 'uv',
    enabled: true,
    conditions: [
      { field: 'current', operator: 'gte', value: 11 },
    ],
    message: {
      title: 'Extreme UV Alert',
      body: 'UV index is {{current}} - EXTREME. Avoid sun exposure. Apply SPF 50+ and reapply every 2 hours.',
      severity: 'critical',
      actionLabel: 'View Safety Tips',
      actionUrl: '/uv',
    },
    cooldownMinutes: 120,
  },
  {
    name: 'High Temperature Warning',
    type: 'weather',
    enabled: true,
    conditions: [
      { field: 'temperature', operator: 'gte', value: 35 },
    ],
    message: {
      title: 'Extreme Heat Warning',
      body: 'Temperature is {{temperature}}°C. Stay hydrated and avoid direct sun exposure.',
      severity: 'warning',
      actionLabel: 'View Weather',
      actionUrl: '/weather',
    },
    cooldownMinutes: 240,
  },
  {
    name: 'Freezing Temperature Warning',
    type: 'weather',
    enabled: true,
    conditions: [
      { field: 'temperature', operator: 'lte', value: 0 },
    ],
    message: {
      title: 'Freezing Temperature Alert',
      body: 'Temperature is {{temperature}}°C. Protect exposed skin and dress warmly.',
      severity: 'warning',
      actionLabel: 'View Weather',
      actionUrl: '/weather',
    },
    cooldownMinutes: 240,
  },
  {
    name: 'Rain Alert',
    type: 'weather',
    enabled: true,
    conditions: [
      { field: 'precipitationProbability', operator: 'gte', value: 70 },
    ],
    message: {
      title: 'Rain Expected',
      body: '{{precipitationProbability}}% chance of rain. Don\'t forget your umbrella!',
      severity: 'info',
      actionLabel: 'View Forecast',
      actionUrl: '/forecast',
    },
    cooldownMinutes: 360,
  },
  {
    name: 'High Wind Warning',
    type: 'weather',
    enabled: true,
    conditions: [
      { field: 'windSpeed', operator: 'gte', value: 50 },
    ],
    message: {
      title: 'High Wind Warning',
      body: 'Wind speed is {{windSpeed}} km/h. Be cautious outdoors.',
      severity: 'warning',
      actionLabel: 'View Details',
      actionUrl: '/weather',
    },
    cooldownMinutes: 180,
    },
  {
    name: 'Poor Visibility Warning',
    type: 'weather',
    enabled: true,
    conditions: [
      { field: 'visibility', operator: 'lt', value: 1000 },
    ],
    message: {
      title: 'Poor Visibility',
      body: 'Visibility is {{visibility}}m. Drive carefully and use headlights.',
      severity: 'warning',
      actionLabel: 'View Weather',
      actionUrl: '/weather',
    },
    cooldownMinutes: 180,
  },
];
export const defaultRules = defaults.map((rule, index) => ({ ...rule, id: 'weather-' + index }));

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

    messages.push({
      ...rule.message, id: rule.id + '-' + now, timestamp: now, isRead: false,
      title: interpolate(rule.message.title), body: interpolate(rule.message.body),
      category: rule.type === 'uv' ? 'uv-alert' : 'weather-alert',
      data: { ruleId: rule.id, ruleName: rule.name, precipitationProbability: rain, uvIndex: uv?.value },
    });
    return { ...rule, lastTriggered: now };
  });
  return { rules: next, messages };
}
