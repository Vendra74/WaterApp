import React, { useCallback, useState } from 'react';
import { Alert, Image } from 'react-native';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { RootStackParamList } from '@/core/navigation';
import { Screen } from '@/ui/components/Screen';
import { AppText } from '@/ui/components/AppText';
import { BigButton } from '@/ui/components/BigButton';
import { Card } from '@/ui/components/Card';
import type { HealthAttachment, HealthEvent } from '@/domain/types';
import { loadAttachments, loadHealthEvent, removeHealthEvent } from '@/services/usecases/records';
import { strings } from '@/i18n';
import { formatISODate } from '@/i18n/format';

export function RecordEventDetailScreen() {
  const nav = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'RecordEventDetail'>>();
  const s = strings();
  const r = s.records;
  const d = r.detail;
  const [event, setEvent] = useState<HealthEvent | null | undefined>(undefined);
  const [attachments, setAttachments] = useState<HealthAttachment[]>([]);

  useFocusEffect(
    useCallback(() => {
      void (async () => {
        setEvent(await loadHealthEvent(route.params.id));
        setAttachments(await loadAttachments(route.params.id));
      })();
    }, [route.params.id]),
  );

  if (event === undefined) return <Screen title={s.nav.recordEvent}><AppText muted>…</AppText></Screen>;
  if (!event || event.deletedAt) return <Screen title={s.nav.recordEvent}><AppText>{d.notFound}</AppText></Screen>;

  const remove = () =>
    Alert.alert(d.deleteTitle, d.deleteBody, [
      { text: s.common.cancel, style: 'cancel' },
      { text: d.delete, style: 'destructive', onPress: () => void removeHealthEvent(event.id).then(() => nav.goBack()) },
    ]);

  return (
    <Screen title={event.title || r.type[event.type]}>
      <Card>
        <AppText variant="heading">{r.type[event.type]}</AppText>
        <AppText>{d.date}: {formatISODate(event.date)}</AppText>
        {event.place ? <AppText>{d.place}: {event.place}</AppText> : null}
        {event.note ? (
          <>
            <AppText bold>{d.note}</AppText>
            <AppText>{event.note}</AppText>
          </>
        ) : null}
      </Card>
      {attachments.length > 0 ? (
        <Card>
          <AppText variant="heading">{d.photos}</AppText>
          {attachments.map((a, i) => (
            <Image key={a.id} source={{ uri: a.uri }} accessibilityLabel={r.form.photoA11y(i + 1)} style={{ width: '100%', height: 260, borderRadius: 12 }} resizeMode="contain" />
          ))}
        </Card>
      ) : null}
      <BigButton kind="secondary" label={d.edit} onPress={() => nav.navigate('RecordEventForm', { id: event.id })} />
      <BigButton kind="danger" label={d.deleteButton} onPress={remove} />
    </Screen>
  );
}
