import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { getDb } from '@/data/db';
import { DOC_PROFILE, getDocument } from '@/data/repositories/documents';
import { listMedications, listOccurrencesBetween } from '@/data/repositories/medications';
import { listHealthEvents } from '@/data/repositories/records';
import { describeDose } from '@/domain/medication/dose';
import { buildHealthReport, escapeHtml, type HealthReport } from '@/domain/records/report';
import { toISODate } from '@/domain/time/time';
import type { ISODate, Profile } from '@/domain/types';
import { strings } from '@/i18n';
import { formatISODate } from '@/i18n/format';
import { describeSchedule } from '@/screens/medications/format';
import { APP_NAME } from '@/config/branding';

/** Monta o relatório a partir do banco local. `from` null = tudo. */
export async function loadHealthReport(from: ISODate | null, now = new Date()): Promise<HealthReport> {
  const db = await getDb();
  const [profile, medications, events, occurrences] = await Promise.all([
    getDocument<Profile>(db, DOC_PROFILE),
    listMedications(db),
    listHealthEvents(db),
    listOccurrencesBetween(db, from ? `${from}T00:00:00.000Z` : '1970-01-01T00:00:00.000Z', `${toISODate(now)}T23:59:59.999Z`),
  ]);
  return buildHealthReport({ profile, medications, events, occurrences, today: toISODate(now), from });
}

/** HTML do PDF: uma coluna, letra grande, sem imagens (os anexos não entram: a pessoa mostra no aparelho). */
export function renderHealthReportHtml(report: HealthReport): string {
  const r = strings().records;
  const t = r.summary;
  const e = escapeHtml;
  const list = (items: string[]) => (items.length ? e(items.join(', ')) : e(strings().common.none));
  const period = report.from ? t.periodFrom(formatISODate(report.from)) : t.periodAll;

  const current = report.currentMedications.length
    ? `<table><tr><th>${e(t.colMedication)}</th><th>${e(t.colDose)}</th><th>${e(t.colSchedule)}</th><th>${e(t.colSince)}</th></tr>${report.currentMedications
        .map(({ medication: m, since }) => `<tr><td>${e(m.name)}${m.presentation ? `<br><small>${e(m.presentation)}</small>` : ''}</td><td>${e(describeDose(m.doseAmount, m.doseUnit))}</td><td>${e(describeSchedule(m))}${m.instructions ? `<br><small>${e(m.instructions)}</small>` : ''}</td><td>${e(formatISODate(since))}</td></tr>`)
        .join('')}</table>`
    : `<p class="muted">${e(strings().common.none)}</p>`;

  const stopped = report.stoppedMedications.length
    ? `<table><tr><th>${e(t.colMedication)}</th><th>${e(t.colSince)}</th><th>${e(t.colStoppedOn)}</th><th>${e(t.colReason)}</th></tr>${report.stoppedMedications
        .map((s) => `<tr><td>${e(s.medication.name)}</td><td>${e(formatISODate(s.since))}</td><td>${e(formatISODate(s.stoppedOn))}</td><td>${e(s.reason || '—')}</td></tr>`)
        .join('')}</table>`
    : `<p class="muted">${e(t.noneInPeriod)}</p>`;

  const events = report.events.length
    ? `<table><tr><th>${e(t.colDate)}</th><th>${e(t.colType)}</th><th>${e(t.colWhat)}</th></tr>${report.events
        .map((ev) => `<tr><td>${e(formatISODate(ev.date))}</td><td>${e(r.type[ev.type])}</td><td><b>${e(ev.title)}</b>${ev.place ? `<br>${e(ev.place)}` : ''}${ev.note ? `<br><small>${e(ev.note)}</small>` : ''}</td></tr>`)
        .join('')}</table>`
    : `<p class="muted">${e(t.noneInPeriod)}</p>`;

  const adherence = report.adherence.length
    ? `<table><tr><th>${e(t.colMedication)}</th><th>${e(t.colTaken)}</th><th>${e(t.colNotTaken)}</th><th>${e(t.colUnconfirmed)}</th></tr>${report.adherence
        .map((a) => `<tr><td>${e(a.medication.name)}</td><td>${a.taken}</td><td>${a.notTaken}</td><td>${a.unconfirmed}</td></tr>`)
        .join('')}</table><p class="muted">${e(t.adherenceNote)}</p>`
    : `<p class="muted">${e(t.noneInPeriod)}</p>`;

  return `<!doctype html><html><head><meta charset="utf-8"><title>${e(t.pdfTitle)}</title>
<style>
  body { font-family: -apple-system, Roboto, Helvetica, Arial, sans-serif; font-size: 15px; color: #111; margin: 32px; }
  h1 { font-size: 24px; margin: 0 0 4px; } h2 { font-size: 19px; margin: 28px 0 8px; border-bottom: 2px solid #333; padding-bottom: 4px; }
  p { margin: 4px 0; } .muted { color: #555; } small { color: #444; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th, td { text-align: left; vertical-align: top; padding: 6px 8px; border-bottom: 1px solid #bbb; }
  th { background: #eee; font-size: 14px; }
  .footer { margin-top: 32px; font-size: 12px; color: #555; border-top: 1px solid #bbb; padding-top: 8px; }
</style></head><body>
<h1>${e(t.pdfTitle)}</h1>
<p class="muted">${e(t.generatedWith(APP_NAME, formatISODate(report.generatedAt)))} · ${e(period)}</p>
<h2>${e(t.person)}</h2>
<p><b>${e(t.name)}:</b> ${e(report.person.name || '—')}${report.person.age !== null ? ` · <b>${e(t.age)}:</b> ${report.person.age}` : ''}</p>
<p><b>${e(t.allergies)}:</b> ${list(report.person.allergies)}</p>
<p><b>${e(t.conditions)}:</b> ${list(report.person.healthConditions)}</p>
${report.person.dietaryRestrictions.length ? `<p><b>${e(t.restrictions)}:</b> ${list(report.person.dietaryRestrictions)}</p>` : ''}
<h2>${e(t.currentMedications)}</h2>${current}
<h2>${e(t.stoppedMedications)}</h2>${stopped}
<h2>${e(t.events)}</h2>${events}
<h2>${e(t.adherence)}</h2>${adherence}
<p class="footer">${e(t.disclaimer)}</p>
</body></html>`;
}

/** Gera o PDF no aparelho e abre o compartilhamento do sistema. Devolve a URI do arquivo. */
export async function shareHealthReportPdf(report: HealthReport): Promise<string> {
  const { uri } = await Print.printToFileAsync({ html: renderHealthReportHtml(report) });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: strings().records.summary.shareDialog });
  }
  return uri;
}
