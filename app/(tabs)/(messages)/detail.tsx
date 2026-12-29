import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, Share } from 'react-native';
import { Action, Card, Copy, Screen } from '@/src/components/ui/Layout';
import { useMessages } from '@/src/context/MessagesContext';

export default function MessageDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { messages, ready, markAsRead, deleteMessages, failed } = useMessages();
  const { t } = useTranslation();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const item = messages.find(message => message.id === id);
  useEffect(() => {
    if (item && !item.isRead) void markAsRead([item.id]);
  }, [item, markAsRead]);
  const target = item?.actionUrl;
  return <Screen title={t('messages.detail.title')} back>
    <Card>
      {failed && <Copy>{t('ui.saveFailed')}</Copy>}
      {item ? <>
        <Copy tone="title">{item.title}</Copy>
        <Copy>{item.body}</Copy>
        {(target === '/uv' || target === '/forecast' || target === '/weather') &&
          <Action label={item.actionLabel ?? t('ui.tap')} onPress={() => router.push(target)} />}
        {Platform.OS !== 'web' && <Action label={t('ui.share')} onPress={() => {
          void Share.share({ title: item.title, message: item.title + '\n' + item.body }).catch(() => {});
        }} />}
        {confirm ? <>
          <Copy>{t('messages.actions.deleteConfirm')}</Copy>
          <Action label={t('ui.confirm')} onPress={async () => {
            const result = await deleteMessages([id]);
            if (result && !result.messages.some(message => message.id === id)) router.replace('/messages');
          }} />
          <Action label={t('common.cancel')} onPress={() => setConfirm(false)} />
        </> : <Action label={t('messages.actions.delete')} onPress={() => setConfirm(true)} />}
      </> : <Copy>{t(ready ? 'messages.empty' : 'common.loading')}</Copy>}
    </Card>
  </Screen>;
}
