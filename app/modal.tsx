import Constants from 'expo-constants';
import { Linking } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Action, Card, Copy, Screen } from '@/src/components/ui/Layout';

export default function About() {
  const { t } = useTranslation();
  return <Screen title={t('ui.about')} back>
    <Card>
      <Copy tone="title">Weather Sunscreen</Copy>
      <Copy>{t('settings.versionLabel', { version: Constants.expoConfig?.version })}</Copy>
      <Copy>{t('ui.privacy')}</Copy>
      <Action label={t('ui.policy')} onPress={() => void Linking.openURL(
        'https://github.com/mneves75/weather-sunscreen-app/blob/main/assets/app_store/common/privacy-policy.md')} />
      <Action label={t('ui.source')} onPress={() => void Linking.openURL('https://open-meteo.com/')} />
      <Copy>{t('ui.advice')}</Copy>
      <Copy>{t('ui.label')}</Copy>
      <Action label="American Academy of Dermatology" onPress={() =>
        void Linking.openURL('https://www.aad.org/public/everyday-care/sun-protection/shade-clothing-sunscreen/how-to-select-sunscreen')} />
    </Card>
  </Screen>;
}
