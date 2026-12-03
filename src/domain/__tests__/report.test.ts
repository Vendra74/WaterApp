import { buildHealthReport, escapeHtml } from '../records/report';
import { newHealthEvent } from '../records/timeline';
import type { MedicationOccurrence } from '../types';
import { makeMedication, makeProfile } from './fixtures';

const TODAY = '2026-11-29';

function occ(medicationId: string, plannedAt: string, status: MedicationOccurrence['status']): MedicationOccurrence {
  return { id: `${medicationId}@${plannedAt}`, medicationId, plannedAt, status, takenAt: null, snoozedUntil: null, note: '', history: [], updatedAt: plannedAt };
}

describe('relatório para a consulta', () => {
  const meds = [
    makeMedication({ id: 'm1', name: 'Losartana', startDate: '2026-02-01' }),
    makeMedication({ id: 'm2', name: 'AAS', startDate: '2024-03-06', endDate: '2026-08-01', stopReason: 'Sangramento' }),
    makeMedication({ id: 'm3', name: 'Antigo', startDate: '2020-01-01', endDate: '2021-01-01' }),
    makeMedication({ id: 'm4', name: 'Futuro', startDate: '2026-11-01', endDate: '2026-12-31' }),
  ];
  const events = [
    newHealthEvent('e1', new Date('2026-11-01T12:00:00.000Z'), { type: 'consultation', date: '2026-11-10', title: 'Cardiologista' }),
    newHealthEvent('e2', new Date('2026-11-01T12:00:00.000Z'), { type: 'procedure', date: '2024-03-05', title: 'Cateterismo' }),
    newHealthEvent('e3', new Date('2026-11-01T12:00:00.000Z'), { type: 'exam', date: '2026-11-11', title: 'Apagado', deletedAt: '2026-11-12T00:00:00.000Z' }),
  ];
  const occurrences = [
    occ('m1', '2026-11-20T08:00:00.000Z', 'taken'),
    occ('m1', '2026-11-21T08:00:00.000Z', 'not_taken'),
    occ('m1', '2026-11-22T08:00:00.000Z', 'unconfirmed'),
    occ('m1', '2026-11-30T08:00:00.000Z', 'scheduled'), // futuro: não conta
    occ('m1', '2026-01-05T08:00:00.000Z', 'taken'), // fora do período
    occ('m4', '2026-11-20T08:00:00.000Z', 'taken'),
  ];

  it('separa medicamentos em uso (inclusive com término futuro) dos interrompidos no período', () => {
    const r = buildHealthReport({ profile: makeProfile(), medications: meds, events, occurrences, today: TODAY, from: '2025-11-29' });
    expect(r.currentMedications.map((m) => m.medication.name)).toEqual(['Futuro', 'Losartana']);
    expect(r.stoppedMedications.map((m) => [m.medication.name, m.stoppedOn, m.reason])).toEqual([['AAS', '2026-08-01', 'Sangramento']]);
  });

  it('sem período, traz todas as interrupções e todas as anotações, sem as apagadas', () => {
    const r = buildHealthReport({ profile: makeProfile(), medications: meds, events, occurrences, today: TODAY, from: null });
    expect(r.stoppedMedications.map((m) => m.medication.name)).toEqual(['AAS', 'Antigo']);
    expect(r.events.map((e) => e.id)).toEqual(['e1', 'e2']);
  });

  it('conta adesão só no período, só até hoje e só para medicamentos em uso', () => {
    const r = buildHealthReport({ profile: makeProfile(), medications: meds, events, occurrences, today: TODAY, from: '2026-11-01' });
    expect(r.adherence.map((a) => [a.medication.name, a.taken, a.notTaken, a.unconfirmed])).toEqual([['Futuro', 1, 0, 0], ['Losartana', 1, 1, 1]]);
    expect(r.events.map((e) => e.id)).toEqual(['e1']);
  });

  it('cabeçalho vem do perfil, ou vazio sem perfil', () => {
    const r = buildHealthReport({ profile: makeProfile({ allergies: ['dipirona'], healthConditions: ['hipertensão'] }), medications: [], events: [], occurrences: [], today: TODAY, from: null });
    expect(r.person).toEqual({ name: 'Maria', age: 78, allergies: ['dipirona'], healthConditions: ['hipertensão'], dietaryRestrictions: [] });
    const vazio = buildHealthReport({ profile: null, medications: [], events: [], occurrences: [], today: TODAY, from: null });
    expect(vazio.person.name).toBe('');
    expect(vazio.person.age).toBeNull();
  });

  it('escapa HTML de textos livres', () => {
    expect(escapeHtml('<b>Dr. "X" & Cia</b>')).toBe('&lt;b&gt;Dr. &quot;X&quot; &amp; Cia&lt;/b&gt;');
  });
});
