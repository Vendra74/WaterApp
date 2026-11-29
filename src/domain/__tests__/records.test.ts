import { buildTimeline, groupByMonth, medicationEvents, medicationStopDate, monthsAgo, newHealthEvent, validateHealthEvent } from '../records/timeline';
import type { HealthEvent } from '../types';
import { makeMedication } from './fixtures';

const TODAY = '2026-11-29';

function event(partial: Partial<HealthEvent> & Pick<HealthEvent, 'id' | 'type' | 'date'>): HealthEvent {
  return newHealthEvent(partial.id, new Date('2026-11-01T12:00:00.000Z'), { title: 'Evento', ...partial });
}

describe('eventos derivados dos medicamentos', () => {
  it('medicamento em uso gera só "iniciou", na data da primeira dose', () => {
    const med = makeMedication({ startDate: '2026-09-15' });
    const events = medicationEvents(med, TODAY);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ id: 'med-start:m1', type: 'medication_started', date: '2026-09-15', title: 'Losartana', medicationId: 'm1', source: 'medication' });
    expect(events[0]!.note).toBe('Comprimido 50 mg · 1 comprimido');
  });

  it('sem data da primeira dose, "iniciou" cai no dia do cadastro', () => {
    const med = makeMedication({ startDate: null, createdAt: '2026-09-01T10:00:00.000Z' });
    expect(medicationEvents(med, TODAY)[0]!.date).toBe('2026-09-01');
  });

  it('data de fim passada gera "interrompeu" com o motivo anotado', () => {
    const med = makeMedication({ startDate: '2026-01-10', endDate: '2026-10-20', stopReason: 'Orientação do cardiologista' });
    const events = medicationEvents(med, TODAY);
    expect(events).toHaveLength(2);
    expect(events[1]).toMatchObject({ id: 'med-stop:m1', type: 'medication_stopped', date: '2026-10-20', note: 'Orientação do cardiologista' });
  });

  it('data de fim no futuro ainda não é interrupção', () => {
    const med = makeMedication({ endDate: '2026-12-31' });
    expect(medicationStopDate(med, TODAY)).toBeNull();
    expect(medicationEvents(med, TODAY)).toHaveLength(1);
  });

  it('medicamento desativado sem data de fim conta a partir da última alteração', () => {
    const med = makeMedication({ active: false, endDate: null, updatedAt: '2026-11-02T15:00:00.000Z' });
    expect(medicationStopDate(med, TODAY)).toBe('2026-11-02');
  });
});

describe('linha do tempo', () => {
  const events = [
    event({ id: 'e1', type: 'consultation', date: '2026-11-10', title: 'Cardiologista' }),
    event({ id: 'e2', type: 'procedure', date: '2024-03-05', title: 'Cateterismo' }),
    event({ id: 'e3', type: 'vaccine', date: '2026-04-20', title: 'Gripe' }),
    event({ id: 'e4', type: 'exam', date: '2026-11-10', title: 'Hemograma', updatedAt: '2026-11-12T00:00:00.000Z' }),
    event({ id: 'apagado', type: 'other', date: '2026-11-11', deletedAt: '2026-11-12T00:00:00.000Z' }),
  ];
  const meds = [
    makeMedication({ id: 'm1', name: 'Losartana', startDate: '2026-02-01' }),
    makeMedication({ id: 'm2', name: 'AAS', startDate: '2024-03-06', endDate: '2026-08-01', stopReason: 'Sangramento' }),
  ];

  it('junta anotados e medicamentos, ignora apagados e ordena do mais recente ao mais antigo', () => {
    const tl = buildTimeline(events, meds, TODAY);
    expect(tl.map((e) => e.id)).toEqual(['e4', 'e1', 'med-stop:m2', 'e3', 'med-start:m1', 'med-start:m2', 'e2']);
  });

  it('filtra por período e por tipo', () => {
    expect(buildTimeline(events, meds, TODAY, { from: '2026-01-01' }).map((e) => e.id)).toEqual(['e4', 'e1', 'med-stop:m2', 'e3', 'med-start:m1']);
    expect(buildTimeline(events, meds, TODAY, { types: ['procedure', 'medication_stopped'] }).map((e) => e.id)).toEqual(['med-stop:m2', 'e2']);
    expect(buildTimeline(events, meds, TODAY, { includeMedications: false })).toHaveLength(4);
    expect(buildTimeline(events, meds, TODAY, { from: '2026-11-10', to: '2026-11-10' }).map((e) => e.id)).toEqual(['e4', 'e1']);
  });

  it('agrupa por mês preservando a ordem', () => {
    const groups = groupByMonth(buildTimeline(events, meds, TODAY));
    expect(groups.map((g) => [g.month, g.events.length])).toEqual([['2026-11', 2], ['2026-08', 1], ['2026-04', 1], ['2026-02', 1], ['2024-03', 2]]);
  });

  it('calcula "últimos N meses" para os filtros', () => {
    expect(monthsAgo('2026-11-29', 6)).toBe('2026-05-29');
    expect(monthsAgo('2026-11-29', 12)).toBe('2025-11-29');
    expect(monthsAgo('2026-03-31', 1)).toBe('2026-03-03'); // fevereiro de 2026 tem 28 dias: o JS avança
  });
});

describe('validação de evento anotado', () => {
  it('exige data válida e título, salvo quando há medicamento relacionado', () => {
    expect(validateHealthEvent({ type: 'consultation', date: '2026-11-10', title: 'Cardiologista', medicationId: null })).toEqual({ ok: true });
    expect(validateHealthEvent({ type: 'consultation', date: '10/11/2026', title: 'x', medicationId: null })).toEqual({ ok: false, reason: 'date' });
    expect(validateHealthEvent({ type: 'consultation', date: '2026-13-40', title: 'x', medicationId: null })).toEqual({ ok: false, reason: 'date' });
    expect(validateHealthEvent({ type: 'consultation', date: '2026-11-10', title: '   ', medicationId: null })).toEqual({ ok: false, reason: 'title' });
    expect(validateHealthEvent({ type: 'medication_stopped', date: '2026-11-10', title: '', medicationId: 'm1' })).toEqual({ ok: true });
  });

  it('evento novo nasce manual, sem exclusão e com os campos de texto vazios', () => {
    const e = newHealthEvent('e9', new Date('2026-11-29T14:00:00.000Z'), { type: 'vaccine', date: '2026-11-29', title: 'Covid' });
    expect(e).toMatchObject({ id: 'e9', type: 'vaccine', title: 'Covid', place: '', note: '', medicationId: null, source: 'manual', deletedAt: null, createdAt: '2026-11-29T14:00:00.000Z' });
  });
});
