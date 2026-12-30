import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import CheckCheck from 'lucide-react-native/icons/check-check';
import Trash2 from 'lucide-react-native/icons/trash';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Action, Card, Copy, Screen, s } from '@/src/components/ui/Layout';
import { useMessages } from '@/src/context/MessagesContext';
import { useColors } from '@/src/theme/theme';
import type { MessageCategory, MessageSeverity } from '@/src/types';

export default function Messages() {
  const { t, i18n } = useTranslation();
  const colors = useColors();
  const router = useRouter();
  const { messages, unreadCount, failed, ready, markAsRead, deleteMessages, retry } = useMessages();
  const [filter, setFilter] = useState<MessageCategory | 'all'>('all');
  const [severity, setSeverity] = useState<MessageSeverity>();
  const [unread, setUnread] = useState(false);
  const [query, setQuery] = useState('');
  const [ids, setIds] = useState<string[] | null>(null);
  const [confirm, setConfirm] = useState<string[]>();
  const choices = [['all', 'all'], ['weather-alert', 'weather'], ['uv-alert', 'uv'], ['system', 'system'], ['info', 'info']] as const;
  function resetSelection() {
    setIds(null);
    setConfirm(undefined);
  }
  const visible = messages.filter(item => (filter === 'all' || filter === item.category) &&
    (!severity || item.severity === severity) && (!unread || !item.isRead) && (item.title + ' ' + item.body).toLowerCase().includes(query.toLowerCase().trim()));
  const targets = visible.filter(item => !ids || ids.includes(item.id)).map(item => item.id);
  const toggle = (id: string) => setIds(previous => previous?.includes(id) ?
    previous.filter(item => item !== id) : [...(previous ?? []), id]);
  const panel = <View style={styles.panel}>
    {failed && <Action label={t('common.retry')} onPress={() => void retry()} />}
    {!ready && !failed && <Copy>{t('common.loading')}</Copy>}
    {ready && messages.length === 0 && <Card>
      <Copy tone="title">{t('messages.empty')}</Copy><Copy>{t('ui.empty')}</Copy>
      <Action label={t('settings.title')} onPress={() => router.push('/settings')} />
    </Card>}
    {messages.length > 0 && <>
      <Copy tone="label">{t('ui.counts', { unread: unreadCount, total: messages.length })}</Copy>
      <TextInput value={query} onChangeText={text => { resetSelection(); setQuery(text); }} accessibilityLabel={t('messages.filters')}
        placeholder={t('messages.filters')} placeholderTextColor={colors.onSurfaceVariant}
        style={[styles.search, { color: colors.onSurface, backgroundColor: colors.surface }]} />
      <View style={s.wrap}>
        {choices.map(([key, label]) => <Action key={key} label={t('messages.categories.' + label)}
          selected={filter === key} onPress={() => { setFilter(key); resetSelection(); }} />)}
        {(['info', 'warning', 'critical'] as const).map(key => <Action key={key}
          label={t('messages.severity.' + key)} selected={severity === key}
          onPress={() => { resetSelection(); setSeverity(severity === key ? undefined : key); }} />)}
        <Action label={t('ui.unread')} selected={unread} onPress={() => { resetSelection(); setUnread(!unread); }} />
      </View>
      {confirm ? <Card>
        <Copy>{t('messages.actions.deleteAllConfirm')} ({confirm.length})</Copy>
        <Action label={t('ui.confirm')} onPress={async () => {
          await deleteMessages(confirm.filter(id => targets.includes(id))); setConfirm(undefined); setIds(null);
        }} />
        <Action label={t('common.cancel')} onPress={() => setConfirm(undefined)} />
      </Card> : <View style={s.wrap}>
        <Action label={t(ids ? 'common.cancel' : 'ui.select')} onPress={() => setIds(ids ? null : [])} />
        <Action label={t(ids ? 'messages.actions.markRead' : 'messages.markAllRead')} disabled={!targets.length}
          icon={CheckCheck} onPress={async () => { await markAsRead(targets); setIds(null); }} />
        <Action compact label={t(ids ? 'messages.actions.delete' : 'messages.deleteAll')} icon={Trash2}
          disabled={!targets.length} onPress={() => setConfirm(targets)} />
      </View>}
      {!visible.length && <Copy>{t('messages.empty')}</Copy>}
    </>}
  </View>;

  return <Screen title={t('messages.title')} list>
    <FlashList data={visible} keyExtractor={item => item.id} ListHeaderComponent={panel} extraData={ids}
      renderItem={({ item }) => <Pressable accessibilityRole={ids ? 'checkbox' : 'link'}
        accessibilityState={{ checked: ids?.includes(item.id) }} onLongPress={() => toggle(item.id)}
        onPress={() => ids ? toggle(item.id) : router.push({ pathname: '/detail', params: { id: item.id } })}>
        <Card style={styles.item}>
          <Copy tone="label">{ids?.includes(item.id) ? '✓  ' : ''}{t(item.isRead ? 'ui.read' : 'ui.unread')}  ·  {new Date(item.timestamp).toLocaleString(i18n.language)}</Copy>
          <Copy tone="title">{item.title}</Copy><Copy>{item.body}</Copy>
        </Card>
      </Pressable>} />
  </Screen>;
}
const styles = StyleSheet.create({
  panel: { gap: 12, paddingBottom: 12 },
  search: { borderRadius: 12, paddingHorizontal: 14, minHeight: 48, fontSize: 16 },
  item: { marginBottom: 12 },
});
