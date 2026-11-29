import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getDb } from '@/data/db';
import { DOC_HYDRATION_SETTINGS, DOC_PROFILE, DOC_RECORDS_SETTINGS, getDocument, setDocument } from '@/data/repositories/documents';
import { insertLog, listAllLogs } from '@/data/repositories/hydration';
import { listMedications, listOccurrencesBetween, upsertMedication, upsertOccurrences } from '@/data/repositories/medications';
import { listContacts, upsertContact } from '@/data/repositories/misc';
import { listAllAttachments, listAllHealthEvents, upsertAttachment, upsertHealthEvent } from '@/data/repositories/records';
import { buildBackupFile, completeMedication, parseBackup, summarizeBackup, type BackupAttachment, type BackupFile, type ParseBackupResult } from '@/domain/backup/format';
import type { HealthAttachment, HydrationSettings, Profile, RecordsSettings } from '@/domain/types';
import { writeAttachmentFromBase64 } from '@/services/records/attachments';
import { APP_NAME } from '@/config/branding';
import { strings } from '@/i18n';

/**
 * Backup e restauração em arquivo único (JSON com as fotos embutidas). Tudo no aparelho: a pessoa
 * guarda o arquivo onde quiser (Drive, iCloud, e-mail para si). Nenhum servidor envolvido.
 */

const MIME_BY_EXT: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', webp: 'image/webp' };

async function attachmentForBackup(a: HealthAttachment): Promise<BackupAttachment | null> {
  try {
    const f = new File(a.uri);
    if (!f.exists) return null;
    const ext = a.uri.split('.').pop()?.toLowerCase() ?? 'jpg';
    return { ...a, base64: await f.base64(), mimeType: MIME_BY_EXT[ext] ?? 'image/jpeg' };
  } catch {
    return null;
  }
}

export async function buildBackup(): Promise<BackupFile> {
  const db = await getDb();
  const attachments = (await Promise.all((await listAllAttachments(db)).map(attachmentForBackup))).filter((a): a is BackupAttachment => a !== null);
  return buildBackupFile(APP_NAME, new Date().toISOString(), {
    profile: await getDocument<Profile>(db, DOC_PROFILE),
    hydrationSettings: await getDocument<HydrationSettings>(db, DOC_HYDRATION_SETTINGS),
    recordsSettings: await getDocument<RecordsSettings>(db, DOC_RECORDS_SETTINGS),
    hydrationLogs: await listAllLogs(db),
    medications: await listMedications(db),
    medicationOccurrences: await listOccurrencesBetween(db, '1970-01-01T00:00:00.000Z', '2999-01-01T00:00:00.000Z'),
    emergencyContacts: await listContacts(db),
    healthEvents: await listAllHealthEvents(db),
    healthAttachments: attachments,
  });
}

/** Gera o arquivo de backup e abre o compartilhamento do sistema para a pessoa guardá-lo. */
export async function shareBackupFile(): Promise<string> {
  const backup = await buildBackup();
  const day = backup.exportedAt.slice(0, 10).replace(/-/g, '');
  const file = new File(Paths.cache, `${APP_NAME.toLowerCase()}-backup-${day}.json`);
  file.write(JSON.stringify(backup));
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: strings().data.backupDialog });
  }
  return file.uri;
}

/** Abre o seletor de arquivos e lê o backup escolhido (sem gravar nada ainda). */
export async function pickBackupFile(): Promise<ParseBackupResult | { ok: false; reason: 'canceled' }> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled || !picked.result) return { ok: false, reason: 'canceled' };
  return parseBackup(await picked.result.text());
}

export interface RestoreSummary { medications: number; hydrationLogs: number; healthEvents: number; attachments: number; contacts: number; hasProfile: boolean }

/**
 * Restaura por mesclagem: itens com o mesmo id são substituídos, os demais somados. Registros de água só
 * entram se ainda não existirem (não têm upsert). Nada passa pela fila de sincronização.
 */
export async function restoreBackup(backup: BackupFile): Promise<RestoreSummary> {
  const db = await getDb();
  const d = backup.data;
  if (d.profile) await setDocument(db, DOC_PROFILE, d.profile);
  if (d.hydrationSettings) await setDocument(db, DOC_HYDRATION_SETTINGS, d.hydrationSettings);
  if (d.recordsSettings) await setDocument(db, DOC_RECORDS_SETTINGS, d.recordsSettings);
  for (const c of d.emergencyContacts) await upsertContact(db, c);
  for (const m of d.medications) await upsertMedication(db, completeMedication(m));
  await upsertOccurrences(db, d.medicationOccurrences, false);
  const existingLogs = new Set((await listAllLogs(db)).map((l) => l.id));
  for (const l of d.hydrationLogs) if (!existingLogs.has(l.id)) await insertLog(db, l);
  for (const e of d.healthEvents) await upsertHealthEvent(db, e);
  let attachments = 0;
  for (const a of d.healthAttachments) {
    try {
      const uri = writeAttachmentFromBase64(a.id, a.base64, a.mimeType);
      await upsertAttachment(db, { id: a.id, eventId: a.eventId, uri, caption: a.caption ?? '', createdAt: a.createdAt });
      attachments += 1;
    } catch {
      // anexo ilegível: segue com os demais
    }
  }
  return { ...summarizeBackup(backup), attachments };
}
