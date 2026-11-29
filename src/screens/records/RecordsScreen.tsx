import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { Screen } from '@/ui/components/Screen';
import { AppText } from '@/ui/components/AppText';
import { BigButton } from '@/ui/components/BigButton';
import { Card } from '@/ui/components/Card';
import { ChoiceGroup, Toggle } from '@/ui/components/Fields';
import { useTheme } from '@/ui/theme';
import { useAppStore } from '@/state/appStore';
import { groupByMonth, monthsAgo } from '@/domain/records/timeline';
import { toISODate } from '@/domain/time/time';
import { HEALTH_EVENT_TYPES, type HealthEvent, type HealthEventType, type RecordsSettings } from '@/domain/types';
import { loadRecordsSettings, loadTimeline, saveRecordsSettings } from '@/services/usecases/records';
import { strings } from '@/i18n';
import { formatISODate } from '@/i18n/format';

type Period = '6' | '12' | 'all';

/** Rótulo do mês "YYYY-MM" para o cabeçalho da linha do tempo. */
function monthHeading(month: string): string {
  const r = strings().records;
  const [y, m] = month.split('-');
  const name = r.monthNames[Number(m) - 1] ?? m ?? '';
  return r.monthLabel(name, y ?? '');
}

/** Linha do evento na lista: data · tipo · título. */
export function eventLine(e: HealthEvent): string {
  const r = strings().records;
  return `${formatISODate(e.date)} · ${r.type[e.type]} · ${e.title}`;
}

export function RecordsScreen() {
  const nav = useNavigation();
  const t = useTheme();
  useAppStore((s) => s.locale);
  const r = strings().records;
  const [settings, setSettings] = useState<RecordsSettings | null>(null);
  const [period, setPeriod] = useState<Period>('12');
  const [type, setType] = useState<HealthEventType | 'all'>('all');
  const [events, setEvents] = useState<HealthEvent[]>([]);

  const reload = useCallback(async () => {
    const st = await loadRecordsSettings();
    setSettings(st);
    if (!st.enabled) return;
    const today = toISODate(new Date());
    const from = period === 'all' ? null : monthsAgo(today, period === '6' ? 6 : 12);
    setEvents(await loadTimeline({ from, types: type === 'all' ? null : [type] }));
  }, [period, type]);

  // Recarrega ao voltar do formulário, do detalhe ou do cadastro de medicamentos (eventos derivados).
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const toggle = async (enabled: boolean) => {
    const next = { ...(settings ?? { enabled: false }), enabled };
    setSettings(next);
    await saveRecordsSettings(next);
    if (enabled) void reload();
  };

  if (settings === null) return <Screen title={r.title}><AppText muted>…</AppText></Screen>;

  if (!settings.enabled) {
    return (
      <Screen title={r.title}>
        <Card>
          <AppText>{r.intro}</AppText>
          <AppText>{r.medsAuto}</AppText>
        </Card>
        <Card tone="alt">
          <AppText variant="small" muted>{r.privacy}</AppText>
        </Card>
        <Toggle label={r.enable} hint={r.enableHint} value={false} onChange={(v) => void toggle(v)} />
      </Screen>
    );
  }

  const groups = groupByMonth(events);
  const open = (e: HealthEvent) => {
    if (e.source === 'medication' && e.medicationId) nav.navigate('MedicationDetail', { id: e.medicationId });
    else nav.navigate('RecordEventDetail', { id: e.id });
  };

  return (
    <Screen title={r.title} footer={<BigButton icon="＋" label={r.add} hint={r.addHint} onPress={() => nav.navigate('RecordEventForm')} />}>
      <BigButton kind="secondary" icon="🩺" label={r.summary.button} hint={r.summary.buttonHint} onPress={() => nav.navigate('HealthSummary')} />
      <ChoiceGroup<Period>
        label={r.period}
        wrap
        options={[
          { value: '6', label: r.period6 },
          { value: '12', label: r.period12 },
          { value: 'all', label: r.periodAll },
        ]}
        value={period}
        onChange={(v) => setPeriod(v as Period)}
      />
      <ChoiceGroup<HealthEventType | 'all'>
        label={r.filterType}
        wrap
        options={[{ value: 'all', label: r.allTypes }, ...HEALTH_EVENT_TYPES.map((ty) => ({ value: ty, label: r.type[ty] }))]}
        value={type}
        onChange={(v) => setType(v as HealthEventType | 'all')}
      />
      {groups.length === 0 ? (
        <Card>
          <AppText muted>{period === 'all' && type === 'all' ? r.empty : r.emptyFiltered}</AppText>
        </Card>
      ) : null}
      {groups.map((g) => (
        <Card key={g.month}>
          <AppText variant="heading">{monthHeading(g.month)}</AppText>
          {g.events.map((e) => (
            <View key={e.id} style={{ gap: 2 }}>
              <BigButton kind="ghost" compact label={eventLine(e)} hint={e.source === 'medication' ? r.fromMedication : undefined} onPress={() => open(e)} />
            </View>
          ))}
        </Card>
      ))}
      <Card tone="alt">
        <AppText variant="small" muted>{r.privacy}</AppText>
        <Toggle label={r.enable} hint={r.enableHint} value={true} onChange={(v) => void toggle(v)} />
      </Card>
      <View style={{ height: t.space(2) }} />
    </Screen>
  );
}
