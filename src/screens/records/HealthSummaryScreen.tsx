import React, { useCallback, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Screen } from '@/ui/components/Screen';
import { AppText } from '@/ui/components/AppText';
import { BigButton } from '@/ui/components/BigButton';
import { Card } from '@/ui/components/Card';
import { Banner, ChoiceGroup } from '@/ui/components/Fields';
import { useAppStore } from '@/state/appStore';
import { describeDose } from '@/domain/medication/dose';
import type { HealthReport } from '@/domain/records/report';
import { monthsAgo } from '@/domain/records/timeline';
import { toISODate } from '@/domain/time/time';
import { loadHealthReport, shareHealthReportPdf } from '@/services/records/report';
import { describeSchedule } from '@/screens/medications/format';
import { strings } from '@/i18n';
import { formatISODate } from '@/i18n/format';

type Period = '6' | '12' | 'all';

/**
 * "Mostrar ao médico": o mesmo conteúdo do PDF, em letras grandes, para a pessoa virar o celular para o
 * profissional. O botão gera o PDF e abre o compartilhamento do sistema.
 */
export function HealthSummaryScreen() {
  useAppStore((s) => s.locale);
  const s = strings();
  const r = s.records;
  const t = r.summary;
  const [period, setPeriod] = useState<Period>('12');
  const [report, setReport] = useState<HealthReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const today = toISODate(new Date());
    setReport(await loadHealthReport(period === 'all' ? null : monthsAgo(today, period === '6' ? 6 : 12)));
  }, [period]);
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const sharePdf = async () => {
    if (!report) return;
    setBusy(true);
    setError(null);
    try {
      await shareHealthReportPdf(report);
    } catch {
      setError(t.pdfFailed);
    } finally {
      setBusy(false);
    }
  };

  const none = <AppText muted>{t.noneInPeriod}</AppText>;
  const list = (items: string[]) => (items.length ? items.join(', ') : s.common.none);

  return (
    <Screen title={t.title} footer={<BigButton icon="📄" label={t.pdfButton} hint={t.pdfHint} onPress={() => void sharePdf()} disabled={busy || !report} />}>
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
      {error ? <Banner tone="warning">{error}</Banner> : null}
      {report ? (
        <>
          <Card>
            <AppText variant="heading">{report.person.name || t.person}{report.person.age !== null ? `, ${t.ageYears(report.person.age)}` : ''}</AppText>
            <AppText><AppText bold>{t.allergies}:</AppText> {list(report.person.allergies)}</AppText>
            <AppText><AppText bold>{t.conditions}:</AppText> {list(report.person.healthConditions)}</AppText>
          </Card>
          <Card>
            <AppText variant="heading">{t.currentMedications}</AppText>
            {report.currentMedications.length === 0 ? <AppText muted>{s.common.none}</AppText> : null}
            {report.currentMedications.map(({ medication: m, since }) => (
              <View key={m.id} style={{ gap: 2 }}>
                <AppText bold>{m.name}{m.presentation ? ` · ${m.presentation}` : ''}</AppText>
                <AppText>{describeDose(m.doseAmount, m.doseUnit)} · {describeSchedule(m)}</AppText>
                <AppText muted variant="small">{t.sinceDate(formatISODate(since))}{m.instructions ? ` · ${m.instructions}` : ''}</AppText>
              </View>
            ))}
          </Card>
          <Card>
            <AppText variant="heading">{t.stoppedMedications}</AppText>
            {report.stoppedMedications.length === 0 ? none : null}
            {report.stoppedMedications.map((st) => (
              <View key={st.medication.id} style={{ gap: 2 }}>
                <AppText bold>{st.medication.name}</AppText>
                <AppText>{t.stoppedLine(formatISODate(st.since), formatISODate(st.stoppedOn))}{st.reason ? ` · ${st.reason}` : ''}</AppText>
              </View>
            ))}
          </Card>
          <Card>
            <AppText variant="heading">{t.events}</AppText>
            {report.events.length === 0 ? none : null}
            {report.events.map((ev) => (
              <View key={ev.id} style={{ gap: 2 }}>
                <AppText bold>{formatISODate(ev.date)} · {r.type[ev.type]}</AppText>
                <AppText>{ev.title}{ev.place ? ` · ${ev.place}` : ''}</AppText>
                {ev.note ? <AppText muted variant="small">{ev.note}</AppText> : null}
              </View>
            ))}
          </Card>
          <Card>
            <AppText variant="heading">{t.adherence}</AppText>
            {report.adherence.length === 0 ? none : null}
            {report.adherence.map((a) => (
              <AppText key={a.medication.id}>{a.medication.name}: {t.adherenceLine(a.taken, a.notTaken, a.unconfirmed)}</AppText>
            ))}
            {report.adherence.length > 0 ? <AppText muted variant="small">{t.adherenceNote}</AppText> : null}
          </Card>
          <AppText muted variant="small">{t.disclaimer}</AppText>
        </>
      ) : (
        <AppText muted>…</AppText>
      )}
    </Screen>
  );
}
