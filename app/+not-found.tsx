import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Action, Screen } from '@/src/components/ui/Layout';

export default function NotFound() {
  const router = useRouter();
  const { t } = useTranslation();
  return <Screen title={t('ui.notFound')}>
    <Action label={t('ui.goHome')} onPress={() => router.replace('/')} primary />
  </Screen>;
}
