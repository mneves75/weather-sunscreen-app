import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { Card, Copy, ExternalLink, PrivacyLink, Screen } from '@/src/components/ui/Layout';

export default function About() {
  const { t } = useTranslation();
  return <Screen title={t('ui.about')} back>
    <Card>
      <Copy tone="title">Weather Sunscreen</Copy>
      <Copy>{t('settings.versionLabel', { version: Constants.expoConfig?.version })}</Copy>
      <Copy>{t('ui.privacy')}</Copy>
      <PrivacyLink />
      <ExternalLink label={t('ui.source')} url="https://open-meteo.com/" />
      <Copy>{t('ui.advice')}</Copy>
      <Copy>{t('ui.label')}</Copy>
      <ExternalLink label="American Academy of Dermatology"
        url="https://www.aad.org/public/everyday-care/sun-protection/shade-clothing-sunscreen/how-to-select-sunscreen" />
    </Card>
  </Screen>;
}
