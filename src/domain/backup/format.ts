/**
 * Formato do arquivo de backup do Cuidar (JSON único, gerado e lido só no aparelho).
 * Regras puras: validação da estrutura e dos itens antes de qualquer gravação. Itens com formato
 * inesperado são descartados um a um (contados em `skipped`), nunca derrubam a restauração inteira.
 */
import type {
  EmergencyContact, HealthAttachment, HealthEvent, HydrationLog, HydrationSettings, Medication, MedicationOccurrence, Profile, RecordsSettings,
} from '../types';
import { HEALTH_EVENT_TYPES } from '../types';

export const BACKUP_FORMAT = 'cuidar-backup';
export const BACKUP_VERSION = 1;

/** Anexo com o conteúdo do arquivo embutido (base64), para o backup ser um arquivo só. */
export interface BackupAttachment extends HealthAttachment {
  base64: string;
  mimeType: string;
}

export interface BackupData {
  profile: Profile | null;
  hydrationSettings: HydrationSettings | null;
  recordsSettings: RecordsSettings | null;
  hydrationLogs: HydrationLog[];
  medications: Medication[];
  medicationOccurrences: MedicationOccurrence[];
  emergencyContacts: EmergencyContact[];
  healthEvents: HealthEvent[];
  healthAttachments: BackupAttachment[];
}

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: number;
  app: string;
  exportedAt: string;
  data: BackupData;
}

export type ParseBackupResult =
  | { ok: true; backup: BackupFile; skipped: number }
  | { ok: false; reason: 'invalid_json' | 'not_backup' | 'newer_version' };

export function buildBackupFile(app: string, exportedAt: string, data: BackupData): BackupFile {
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, app, exportedAt, data };
}

export function parseBackup(text: string): ParseBackupResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'invalid_json' };
  }
  if (!isObject(raw) || raw.format !== BACKUP_FORMAT || !isObject(raw.data)) return { ok: false, reason: 'not_backup' };
  if (typeof raw.version !== 'number' || raw.version > BACKUP_VERSION) return { ok: false, reason: 'newer_version' };
  const d = raw.data;
  let skipped = 0;
  const take = <T>(v: unknown, check: (x: unknown) => x is T): T[] => {
    if (!Array.isArray(v)) return [];
    const ok: T[] = [];
    for (const item of v) {
      if (check(item)) ok.push(item);
      else skipped += 1;
    }
    return ok;
  };
  const data: BackupData = {
    profile: isObject(d.profile) && isStr(d.profile.id) ? (d.profile as unknown as Profile) : null,
    hydrationSettings: isObject(d.hydrationSettings) && typeof d.hydrationSettings.enabled === 'boolean' ? (d.hydrationSettings as unknown as HydrationSettings) : null,
    recordsSettings: isObject(d.recordsSettings) && typeof d.recordsSettings.enabled === 'boolean' ? { enabled: d.recordsSettings.enabled } : null,
    hydrationLogs: take(d.hydrationLogs, isHydrationLog),
    medications: take(d.medications, isMedication),
    medicationOccurrences: take(d.medicationOccurrences, isOccurrence),
    emergencyContacts: take(d.emergencyContacts, isContact),
    healthEvents: take(d.healthEvents, isHealthEvent),
    healthAttachments: take(d.healthAttachments, isBackupAttachment),
  };
  return { ok: true, backup: { format: BACKUP_FORMAT, version: raw.version, app: isStr(raw.app) ? raw.app : '', exportedAt: isStr(raw.exportedAt) ? raw.exportedAt : '', data }, skipped };
}

/** Quantos itens de cada tipo o backup traz (para a tela confirmar antes de restaurar). */
export function summarizeBackup(b: BackupFile): { medications: number; hydrationLogs: number; healthEvents: number; attachments: number; contacts: number; hasProfile: boolean } {
  return {
    medications: b.data.medications.length,
    hydrationLogs: b.data.hydrationLogs.length,
    healthEvents: b.data.healthEvents.length,
    attachments: b.data.healthAttachments.length,
    contacts: b.data.emergencyContacts.length,
    hasProfile: b.data.profile !== null,
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

function isHydrationLog(v: unknown): v is HydrationLog {
  return isObject(v) && isStr(v.id) && isStr(v.at) && typeof v.volumeMl === 'number' && isStr(v.beverage) && isStr(v.createdAt) && isStr(v.updatedAt);
}
function isMedication(v: unknown): v is Medication {
  return isObject(v) && isStr(v.id) && isStr(v.name) && isStr(v.scheduleType) && Array.isArray(v.times) && Array.isArray(v.weekdays) && typeof v.active === 'boolean' && isStr(v.createdAt) && isStr(v.updatedAt);
}
function isOccurrence(v: unknown): v is MedicationOccurrence {
  return isObject(v) && isStr(v.id) && isStr(v.medicationId) && isStr(v.plannedAt) && isStr(v.status) && Array.isArray(v.history) && isStr(v.updatedAt);
}
function isContact(v: unknown): v is EmergencyContact {
  return isObject(v) && isStr(v.id) && isStr(v.name) && typeof v.phone === 'string';
}
function isHealthEvent(v: unknown): v is HealthEvent {
  return isObject(v) && isStr(v.id) && isStr(v.type) && (HEALTH_EVENT_TYPES as string[]).includes(v.type) && isStr(v.date) && typeof v.title === 'string' && isStr(v.createdAt) && isStr(v.updatedAt);
}
function isBackupAttachment(v: unknown): v is BackupAttachment {
  return isObject(v) && isStr(v.id) && isStr(v.eventId) && isStr(v.base64) && isStr(v.mimeType) && isStr(v.createdAt);
}

/** Normaliza um medicamento de backup antigo (campos novos ausentes ganham o padrão). */
export function completeMedication(m: Medication): Medication {
  return { ...m, intervalDays: m.intervalDays ?? null, stopReason: m.stopReason ?? '', photoUri: m.photoUri ?? null };
}
