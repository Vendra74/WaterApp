/**
 * Relatório para a consulta ("Mostrar ao médico" e PDF). Regras puras: só organiza o que já está gravado.
 * Nenhum cálculo clínico, nenhuma recomendação: é um resumo do histórico para a pessoa levar ao profissional.
 */
import type { HealthEvent, ISODate, Medication, MedicationOccurrence, Profile } from '../types';
import { buildTimeline, medicationStartDate, medicationStopDate } from './timeline';

export interface ReportMedication {
  medication: Medication;
  since: ISODate;
}

export interface ReportStoppedMedication {
  medication: Medication;
  since: ISODate;
  stoppedOn: ISODate;
  reason: string;
}

/** Adesão no período: contagem simples das doses registradas (nada é inferido). */
export interface ReportAdherence {
  medication: Medication;
  taken: number;
  notTaken: number;
  unconfirmed: number;
}

export interface HealthReport {
  generatedAt: ISODate;
  /** Início do período coberto (null = tudo). */
  from: ISODate | null;
  person: {
    name: string;
    age: number | null;
    allergies: string[];
    healthConditions: string[];
    dietaryRestrictions: string[];
  };
  currentMedications: ReportMedication[];
  stoppedMedications: ReportStoppedMedication[];
  /** Anotações do histórico no período (consultas, vacinas, exames...), sem os eventos derivados de medicamento. */
  events: HealthEvent[];
  adherence: ReportAdherence[];
}

export interface ReportInput {
  profile: Profile | null;
  medications: Medication[];
  events: HealthEvent[];
  occurrences: MedicationOccurrence[];
  today: ISODate;
  from: ISODate | null;
}

export function buildHealthReport(input: ReportInput): HealthReport {
  const { profile, medications, events, occurrences, today, from } = input;
  const byName = (a: Medication, b: Medication) => a.name.localeCompare(b.name);
  const current: ReportMedication[] = [];
  const stopped: ReportStoppedMedication[] = [];
  for (const med of [...medications].sort(byName)) {
    const since = medicationStartDate(med);
    const stoppedOn = medicationStopDate(med, today);
    if (!stoppedOn) current.push({ medication: med, since });
    else if (!from || stoppedOn >= from) stopped.push({ medication: med, since, stoppedOn, reason: med.stopReason });
  }
  stopped.sort((a, b) => b.stoppedOn.localeCompare(a.stoppedOn));

  const inPeriod = (iso: string) => !from || iso.slice(0, 10) >= from;
  const adherence: ReportAdherence[] = current
    .map(({ medication }) => {
      const occs = occurrences.filter((o) => o.medicationId === medication.id && inPeriod(o.plannedAt) && o.plannedAt.slice(0, 10) <= today);
      return {
        medication,
        taken: occs.filter((o) => o.status === 'taken').length,
        notTaken: occs.filter((o) => o.status === 'not_taken').length,
        unconfirmed: occs.filter((o) => o.status === 'unconfirmed').length,
      };
    })
    .filter((a) => a.taken + a.notTaken + a.unconfirmed > 0);

  return {
    generatedAt: today,
    from,
    person: {
      name: profile?.name ?? '',
      age: profile?.age ?? null,
      allergies: profile?.allergies ?? [],
      healthConditions: profile?.healthConditions ?? [],
      dietaryRestrictions: profile?.dietaryRestrictions ?? [],
    },
    currentMedications: current,
    stoppedMedications: stopped,
    events: buildTimeline(events, [], today, { from, includeMedications: false }),
    adherence,
  };
}

/** Escapa texto para HTML (o PDF é gerado a partir de HTML; nomes e anotações são texto livre). */
export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
