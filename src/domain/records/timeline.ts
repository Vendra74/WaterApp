/**
 * Linha do tempo do histórico de saúde ("Minha saúde"). Regras puras, sem React Native.
 *
 * Eventos de medicamento (iniciou / interrompeu) NÃO ficam gravados: são derivados do cadastro de
 * medicamentos a cada leitura, para não duplicar dados nem sair de sincronia com a prescrição.
 */
import type { HealthEvent, HealthEventType, ISODate, Medication } from '../types';
import { toISODate } from '../time/time';

export const MEDICATION_STARTED_PREFIX = 'med-start:';
export const MEDICATION_STOPPED_PREFIX = 'med-stop:';

/** Dia em que o uso começou: a data da primeira dose, ou, se não informada, o dia do cadastro. */
export function medicationStartDate(med: Medication): ISODate {
  return med.startDate ?? toISODate(new Date(med.createdAt));
}

/**
 * Dia em que o uso terminou, ou null se o medicamento continua em uso.
 * Prioridade: data de fim informada; senão, medicamento desativado conta a partir da última alteração.
 * Uma data de fim no futuro ainda não é interrupção.
 */
export function medicationStopDate(med: Medication, today: ISODate): ISODate | null {
  if (med.endDate && med.endDate <= today) return med.endDate;
  if (!med.active) return med.endDate ?? toISODate(new Date(med.updatedAt));
  return null;
}

/** Gera os eventos "iniciou" e "interrompeu" de um medicamento. Ids determinísticos evitam duplicidade. */
export function medicationEvents(med: Medication, today: ISODate): HealthEvent[] {
  const base = {
    title: med.name,
    place: '',
    medicationId: med.id,
    source: 'medication' as const,
    deletedAt: null,
    createdAt: med.createdAt,
    updatedAt: med.updatedAt,
  };
  const events: HealthEvent[] = [
    {
      ...base,
      id: `${MEDICATION_STARTED_PREFIX}${med.id}`,
      type: 'medication_started',
      date: medicationStartDate(med),
      note: [med.presentation, med.doseAmount && med.doseUnit ? `${med.doseAmount} ${med.doseUnit}` : ''].filter(Boolean).join(' · '),
    },
  ];
  const stop = medicationStopDate(med, today);
  if (stop) {
    events.push({
      ...base,
      id: `${MEDICATION_STOPPED_PREFIX}${med.id}`,
      type: 'medication_stopped',
      date: stop,
      note: med.stopReason,
    });
  }
  return events;
}

export function allMedicationEvents(meds: Medication[], today: ISODate): HealthEvent[] {
  return meds.flatMap((m) => medicationEvents(m, today));
}

export interface TimelineFilter {
  /** Inclusive, data local. */
  from?: ISODate | null;
  /** Inclusive, data local. */
  to?: ISODate | null;
  types?: HealthEventType[] | null;
  /** Incluir eventos derivados dos medicamentos (padrão: sim). */
  includeMedications?: boolean;
}

/**
 * Monta a linha do tempo: eventos anotados (sem os apagados) + eventos derivados dos medicamentos,
 * filtrados e ordenados do mais recente para o mais antigo. Empate de dia: o anotado por último primeiro.
 */
export function buildTimeline(events: HealthEvent[], meds: Medication[], today: ISODate, filter: TimelineFilter = {}): HealthEvent[] {
  const includeMeds = filter.includeMedications !== false;
  const all = [...events.filter((e) => !e.deletedAt), ...(includeMeds ? allMedicationEvents(meds, today) : [])];
  const types = filter.types && filter.types.length > 0 ? new Set(filter.types) : null;
  return all
    .filter((e) => (!filter.from || e.date >= filter.from) && (!filter.to || e.date <= filter.to) && (!types || types.has(e.type)))
    .sort((a, b) => (a.date === b.date ? b.updatedAt.localeCompare(a.updatedAt) : b.date.localeCompare(a.date)));
}

/** Agrupa a linha do tempo por mês ("YYYY-MM"), preservando a ordem recebida. */
export function groupByMonth(events: HealthEvent[]): { month: string; events: HealthEvent[] }[] {
  const groups: { month: string; events: HealthEvent[] }[] = [];
  for (const e of events) {
    const month = e.date.slice(0, 7);
    const last = groups[groups.length - 1];
    if (last && last.month === month) last.events.push(e);
    else groups.push({ month, events: [e] });
  }
  return groups;
}

/** Primeiro dia do período "últimos N meses" a partir de hoje (para os filtros 6 meses / 12 meses). */
export function monthsAgo(today: ISODate, months: number): ISODate {
  const [y, m, d] = today.split('-').map(Number);
  const date = new Date(y ?? 1970, (m ?? 1) - 1 - months, d ?? 1);
  return toISODate(date);
}

/** Validação mínima de um evento anotado à mão: tipo, data válida e título (ou nome do medicamento). */
export function validateHealthEvent(e: Pick<HealthEvent, 'type' | 'date' | 'title' | 'medicationId'>): { ok: true } | { ok: false; reason: 'date' | 'title' } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date) || Number.isNaN(new Date(`${e.date}T00:00:00`).getTime())) return { ok: false, reason: 'date' };
  if (e.title.trim().length === 0 && !e.medicationId) return { ok: false, reason: 'title' };
  return { ok: true };
}

/** Evento novo com os padrões preenchidos (a UI só precisa do que a pessoa digitou). */
export function newHealthEvent(id: string, now: Date, partial: Partial<HealthEvent> & Pick<HealthEvent, 'type' | 'date'>): HealthEvent {
  return {
    id,
    title: '',
    place: '',
    note: '',
    medicationId: null,
    source: 'manual',
    deletedAt: null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    ...partial,
  };
}
