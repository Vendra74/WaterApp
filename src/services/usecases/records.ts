import { getDb } from '@/data/db';
import { DOC_RECORDS_SETTINGS, getDocument, setDocument } from '@/data/repositories/documents';
import { listMedications } from '@/data/repositories/medications';
import {
  deleteAttachment,
  getHealthEvent,
  listAttachments,
  listHealthEvents,
  softDeleteHealthEvent,
  upsertAttachment,
  upsertHealthEvent,
} from '@/data/repositories/records';
import { buildTimeline, type TimelineFilter } from '@/domain/records/timeline';
import { toISODate } from '@/domain/time/time';
import { DEFAULT_RECORDS_SETTINGS, type HealthAttachment, type HealthEvent, type RecordsSettings } from '@/domain/types';

/** Casos de uso do módulo "Minha saúde". Tudo local: nenhuma chamada de rede. */

export async function loadRecordsSettings(): Promise<RecordsSettings> {
  const db = await getDb();
  return { ...DEFAULT_RECORDS_SETTINGS, ...((await getDocument<Partial<RecordsSettings>>(db, DOC_RECORDS_SETTINGS)) ?? {}) };
}

export async function saveRecordsSettings(settings: RecordsSettings): Promise<void> {
  await setDocument(await getDb(), DOC_RECORDS_SETTINGS, settings);
}

/** Linha do tempo pronta para exibir: eventos anotados + iniciou/interrompeu medicamentos. */
export async function loadTimeline(filter: TimelineFilter = {}, now = new Date()): Promise<HealthEvent[]> {
  const db = await getDb();
  const [events, meds] = await Promise.all([listHealthEvents(db), listMedications(db)]);
  return buildTimeline(events, meds, toISODate(now), filter);
}

export async function loadHealthEvent(id: string): Promise<HealthEvent | null> {
  return getHealthEvent(await getDb(), id);
}

export async function saveHealthEvent(e: HealthEvent): Promise<void> {
  await upsertHealthEvent(await getDb(), { ...e, updatedAt: new Date().toISOString() });
}

export async function removeHealthEvent(id: string): Promise<void> {
  await softDeleteHealthEvent(await getDb(), id);
}

export async function loadAttachments(eventId: string): Promise<HealthAttachment[]> {
  return listAttachments(await getDb(), eventId);
}

export async function saveAttachment(a: HealthAttachment): Promise<void> {
  await upsertAttachment(await getDb(), a);
}

export async function removeAttachment(id: string): Promise<void> {
  await deleteAttachment(await getDb(), id);
}
