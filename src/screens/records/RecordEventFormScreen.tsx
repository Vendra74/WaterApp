import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { RootStackParamList } from '@/core/navigation';
import { Screen } from '@/ui/components/Screen';
import { AppText } from '@/ui/components/AppText';
import { BigButton } from '@/ui/components/BigButton';
import { Banner, ChoiceGroup, TextField } from '@/ui/components/Fields';
import { Card } from '@/ui/components/Card';
import { useTheme } from '@/ui/theme';
import { newId } from '@/domain/ids';
import { newHealthEvent, validateHealthEvent } from '@/domain/records/timeline';
import { toISODate } from '@/domain/time/time';
import { HEALTH_EVENT_TYPES, type HealthAttachment, type HealthEvent, type HealthEventType } from '@/domain/types';
import { loadAttachments, loadHealthEvent, removeAttachment, saveAttachment, saveHealthEvent } from '@/services/usecases/records';
import { deleteAttachmentFile, importAttachment } from '@/services/records/attachments';
import { applyDocumentDraft, describeDocumentDraft } from '@/domain/records/documentDraft';
import { consentTextDocuments, hasDocumentConsent, isDocumentReadingAvailable, readDocumentPhoto, setDocumentConsent } from '@/services/ai/documentReader';
import { strings } from '@/i18n';

export const MAX_ATTACHMENTS = 3;

/** Tipos que a pessoa anota à mão: os de medicamento entram sozinhos pelo cadastro. */
const MANUAL_TYPES: HealthEventType[] = HEALTH_EVENT_TYPES.filter((t) => t !== 'medication_started' && t !== 'medication_stopped');

export function RecordEventFormScreen() {
  const nav = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'RecordEventForm'>>();
  const id = route.params?.id;
  const s = strings();
  const f = s.records.form;
  const [event, setEvent] = useState<HealthEvent>(() => newHealthEvent(newId('h-'), new Date(), { type: 'consultation', date: toISODate(new Date()) }));
  const [attachments, setAttachments] = useState<HealthAttachment[]>([]);
  /** Anexos adicionados nesta edição e ainda não gravados (gravam ao salvar; apagam ao cancelar). */
  const [pending, setPending] = useState<HealthAttachment[]>([]);
  const [removed, setRemoved] = useState<HealthAttachment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(!id);
  const [reading, setReading] = useState(false);
  const [readResult, setReadResult] = useState<{ filled: string[]; missing: string[]; notes: string } | null>(null);
  const [consent, setConsent] = useState<boolean | null>(null);
  const t = useTheme();
  const rd = s.records.read;
  const canRead = isDocumentReadingAvailable();
  useEffect(() => {
    if (canRead) void hasDocumentConsent().then(setConsent);
  }, [canRead]);

  useEffect(() => {
    if (!id) return;
    void (async () => {
      const e = await loadHealthEvent(id);
      if (e) setEvent(e);
      setAttachments(await loadAttachments(id));
      setLoaded(true);
    })();
  }, [id]);

  const set = (patch: Partial<HealthEvent>) => setEvent((x) => ({ ...x, ...patch }));
  const visible = [...attachments, ...pending];

  const ensureConsent = (): Promise<boolean> =>
    new Promise((resolve) => {
      if (consent) return resolve(true);
      Alert.alert(rd.consentTitle, consentTextDocuments(), [
        { text: rd.consentLater, style: 'cancel', onPress: () => resolve(false) },
        { text: rd.consentAccept, onPress: () => void setDocumentConsent(true).then(() => { setConsent(true); resolve(true); }) },
      ]);
    });

  /** Lê o documento pela foto, preenche o rascunho e guarda a foto como anexo da anotação. */
  const fillFromPhoto = async (camera: boolean) => {
    if (visible.length >= MAX_ATTACHMENTS) return setError(f.maxPhotos);
    if (!(await ensureConsent())) return;
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert(f.noPermissionTitle, f.noPermissionBody);
    const opts = { mediaTypes: ['images' as const], quality: 0.5, base64: true };
    const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    const asset = !r.canceled ? r.assets[0] : undefined;
    if (!asset?.base64) return;
    setReading(true);
    setReadResult(null);
    setError(null);
    try {
      const result = await readDocumentPhoto(asset.base64, asset.mimeType ?? 'image/jpeg');
      if (!result.ok) return setError(result.error);
      setEvent((x) => applyDocumentDraft(x, result.draft));
      const desc = describeDocumentDraft(result.draft);
      setReadResult({ filled: desc.filled.map((k) => rd.field[k]), missing: desc.missing.map((k) => rd.field[k]), notes: result.draft.notes });
      const a = await importAttachment(event.id, asset.uri, asset.mimeType);
      setPending((p) => [...p, a]);
    } catch {
      setError(f.photoFailed);
    } finally {
      setReading(false);
    }
  };

  const pickPhoto = async (camera: boolean) => {
    if (visible.length >= MAX_ATTACHMENTS) return setError(f.maxPhotos);
    const perm = camera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert(f.noPermissionTitle, f.noPermissionBody);
    const r = camera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    const asset = !r.canceled ? r.assets[0] : undefined;
    if (!asset) return;
    try {
      const a = await importAttachment(event.id, asset.uri, asset.mimeType);
      setPending((p) => [...p, a]);
      setError(null);
    } catch {
      setError(f.photoFailed);
    }
  };

  const removePhoto = (a: HealthAttachment) => {
    if (pending.some((p) => p.id === a.id)) {
      setPending((p) => p.filter((x) => x.id !== a.id));
      deleteAttachmentFile(a.uri);
    } else {
      setAttachments((p) => p.filter((x) => x.id !== a.id));
      setRemoved((p) => [...p, a]);
    }
  };

  const cancel = () => {
    for (const a of pending) deleteAttachmentFile(a.uri);
    nav.goBack();
  };

  const save = async () => {
    const title = event.title.trim();
    const v = validateHealthEvent({ ...event, title });
    if (!v.ok) return setError(v.reason === 'date' ? f.errDate : f.errTitle);
    setBusy(true);
    try {
      await saveHealthEvent({ ...event, title, place: event.place.trim(), note: event.note.trim() });
      for (const a of pending) await saveAttachment(a);
      for (const a of removed) {
        await removeAttachment(a.id);
        deleteAttachmentFile(a.uri);
      }
      nav.goBack();
    } finally {
      setBusy(false);
    }
  };

  if (!loaded) return <Screen title={f.titleEdit}><AppText muted>…</AppText></Screen>;

  return (
    <Screen
      title={id ? f.titleEdit : f.titleNew}
      footer={
        <View style={{ gap: 8 }}>
          <BigButton label={s.common.save} onPress={() => void save()} disabled={busy} />
          <BigButton kind="ghost" compact label={s.common.cancel} onPress={cancel} />
        </View>
      }
    >
      {canRead ? (
        <Card tone="alt">
          <AppText variant="heading">{rd.title}</AppText>
          <AppText>{rd.body}</AppText>
          {reading ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }} accessibilityLiveRegion="polite">
              <ActivityIndicator color={t.colors.primary} />
              <AppText bold>{rd.reading}</AppText>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <BigButton kind="secondary" compact style={{ flex: 1 }} icon="📷" label={rd.takePhoto} onPress={() => void fillFromPhoto(true)} />
              <BigButton kind="secondary" compact style={{ flex: 1 }} label={rd.choosePhoto} onPress={() => void fillFromPhoto(false)} />
            </View>
          )}
          <AppText muted variant="small">{rd.notStored}</AppText>
        </Card>
      ) : null}
      {readResult ? (
        <Banner tone="success" title={rd.filledTitle}>
          {readResult.filled.length ? rd.filledRead(readResult.filled.join(', ')) : ''}
          {readResult.missing.length ? rd.filledMissing(readResult.missing.join(', ')) : ''}
          {readResult.notes}
        </Banner>
      ) : null}
      <ChoiceGroup<HealthEventType>
        label={f.typeLabel}
        wrap
        options={MANUAL_TYPES.map((ty) => ({ value: ty, label: s.records.type[ty] }))}
        value={event.type}
        onChange={(v) => set({ type: v as HealthEventType })}
      />
      <TextField label={f.date} hint={f.dateHint} value={event.date} onChangeText={(v) => set({ date: v.trim() })} keyboardType="numbers-and-punctuation" />
      <BigButton kind="secondary" compact label={f.today} onPress={() => set({ date: toISODate(new Date()) })} />
      <TextField label={f.title} hint={f.titleHint} value={event.title} onChangeText={(v) => set({ title: v })} />
      <TextField label={f.place} value={event.place} onChangeText={(v) => set({ place: v })} />
      <TextField label={f.note} hint={f.noteHint} value={event.note} onChangeText={(v) => set({ note: v })} multiline />
      <View style={{ gap: 8 }}>
        <AppText variant="label" bold>{f.photos}</AppText>
        <AppText variant="small" muted>{f.photosHint}</AppText>
        {visible.map((a, i) => (
          <View key={a.id} style={{ gap: 4 }}>
            <Image source={{ uri: a.uri }} accessibilityLabel={f.photoA11y(i + 1)} style={{ width: '100%', height: 200, borderRadius: 12 }} resizeMode="cover" />
            <BigButton kind="ghost" compact label={f.removePhoto} onPress={() => removePhoto(a)} />
          </View>
        ))}
        {visible.length < MAX_ATTACHMENTS ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <BigButton kind="secondary" compact style={{ flex: 1 }} label={f.takePhoto} onPress={() => void pickPhoto(true)} />
            <BigButton kind="secondary" compact style={{ flex: 1 }} label={f.choosePhoto} onPress={() => void pickPhoto(false)} />
          </View>
        ) : null}
      </View>
      {error ? <Banner tone="warning">{error}</Banner> : null}
    </Screen>
  );
}
