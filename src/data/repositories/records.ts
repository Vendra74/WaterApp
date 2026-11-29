import type { DB } from '../db';
import type { HealthAttachment, HealthEvent } from '@/domain/types';

/**
 * Histórico de saúde ("Minha saúde"). Fica SÓ no aparelho: nada aqui passa pela sync_outbox.
 * Eventos apagados pela pessoa ficam marcados (deleted_at) para a exportação/backup registrar a exclusão.
 */

interface EventRow {
  id: string; type: string; date: string; title: string; place: string; note: string; medication_id: string | null;
  source: string; deleted_at: string | null; created_at: string; updated_at: string;
}

const eventFromRow = (r: EventRow): HealthEvent => ({
  id: r.id,
  type: r.type as HealthEvent['type'],
  date: r.date,
  title: r.title,
  place: r.place,
  note: r.note,
  medicationId: r.medication_id,
  source: r.source as HealthEvent['source'],
  deletedAt: r.deleted_at,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/** Eventos não apagados, do mais recente para o mais antigo. */
export async function listHealthEvents(db: DB): Promise<HealthEvent[]> {
  const rows = await db.getAllAsync<EventRow>('SELECT * FROM health_events WHERE deleted_at IS NULL ORDER BY date DESC, updated_at DESC');
  return rows.map(eventFromRow);
}

/** Todos os eventos, inclusive apagados (exportação e backup). */
export async function listAllHealthEvents(db: DB): Promise<HealthEvent[]> {
  const rows = await db.getAllAsync<EventRow>('SELECT * FROM health_events ORDER BY date DESC, updated_at DESC');
  return rows.map(eventFromRow);
}

export async function getHealthEvent(db: DB, id: string): Promise<HealthEvent | null> {
  const row = await db.getFirstAsync<EventRow>('SELECT * FROM health_events WHERE id = ?', id);
  return row ? eventFromRow(row) : null;
}

export async function upsertHealthEvent(db: DB, e: HealthEvent): Promise<void> {
  await db.runAsync(
    `INSERT INTO health_events(id, type, date, title, place, note, medication_id, source, deleted_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET type=excluded.type, date=excluded.date, title=excluded.title, place=excluded.place, note=excluded.note,
       medication_id=excluded.medication_id, source=excluded.source, deleted_at=excluded.deleted_at, updated_at=excluded.updated_at`,
    e.id, e.type, e.date, e.title, e.place, e.note, e.medicationId, e.source, e.deletedAt, e.createdAt, e.updatedAt,
  );
}

/** Marca o evento como apagado (a pessoa pode ver e desfazer pelo backup). */
export async function softDeleteHealthEvent(db: DB, id: string, at = new Date().toISOString()): Promise<void> {
  await db.runAsync('UPDATE health_events SET deleted_at = ?, updated_at = ? WHERE id = ?', at, at, id);
}

/** Remove de vez o evento e seus anexos (registros do banco; os arquivos ficam a cargo do chamador). */
export async function purgeHealthEvent(db: DB, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM health_attachments WHERE event_id = ?', id);
    await db.runAsync('DELETE FROM health_events WHERE id = ?', id);
  });
}

interface AttachmentRow { id: string; event_id: string; uri: string; caption: string; created_at: string }

const attachmentFromRow = (r: AttachmentRow): HealthAttachment => ({ id: r.id, eventId: r.event_id, uri: r.uri, caption: r.caption, createdAt: r.created_at });

export async function listAttachments(db: DB, eventId: string): Promise<HealthAttachment[]> {
  const rows = await db.getAllAsync<AttachmentRow>('SELECT * FROM health_attachments WHERE event_id = ? ORDER BY created_at', eventId);
  return rows.map(attachmentFromRow);
}

export async function listAllAttachments(db: DB): Promise<HealthAttachment[]> {
  const rows = await db.getAllAsync<AttachmentRow>('SELECT * FROM health_attachments ORDER BY created_at');
  return rows.map(attachmentFromRow);
}

export async function upsertAttachment(db: DB, a: HealthAttachment): Promise<void> {
  await db.runAsync(
    `INSERT INTO health_attachments(id, event_id, uri, caption, created_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET uri=excluded.uri, caption=excluded.caption`,
    a.id, a.eventId, a.uri, a.caption, a.createdAt,
  );
}

export async function deleteAttachment(db: DB, id: string): Promise<void> {
  await db.runAsync('DELETE FROM health_attachments WHERE id = ?', id);
}
