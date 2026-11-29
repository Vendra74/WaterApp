import type { DB } from '../db';

/** Documentos JSON versionados (perfil, configurações). */
export async function getDocument<T>(db: DB, key: string): Promise<T | null> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM documents WHERE key = ?', key);
  if (!row) return null;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return null;
  }
}

export async function setDocument<T>(db: DB, key: string, value: T): Promise<void> {
  await db.runAsync(
    'INSERT INTO documents(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
    key,
    JSON.stringify(value),
    new Date().toISOString(),
  );
}

export const DOC_PROFILE = 'profile';
export const DOC_HYDRATION_SETTINGS = 'hydration_settings';
export const DOC_CARE = 'care';
export const DOC_NOTIFICATION_STATE = 'notification_state';
export const DOC_CAREGIVER_ALERT_STATE = 'caregiver_alert_state';
export const DOC_OCCURRENCES_QUEUED = 'occurrences_queued';
/** Sugestões de horário recusadas: chave → instante da recusa. */
export const DOC_DISMISSED_SUGGESTIONS = 'dismissed_suggestions';
/** Consentimento para enviar fotos de receita ao serviço de leitura: { acceptedAt } ou ausente. */
export const DOC_AI_CONSENT = 'ai_consent';
/** Idioma escolhido em Mais → Idioma: { preference: 'auto' | 'pt-BR' | 'en' } ou ausente (= auto). */
export const DOC_LANGUAGE = 'language';
/** Chave da última resposta de notificação tratada (evita registrar duas vezes a mesma ação). */
export const DOC_LAST_NOTIFICATION_RESPONSE = 'last_notification_response';
/** Módulo “Minha saúde”: { enabled } ou ausente (= desligado). Ver `RecordsSettings`. */
export const DOC_RECORDS_SETTINGS = 'records_settings';
/** Consentimento para enviar fotos de documentos de saúde (laudos, vacinas) ao serviço de leitura: { acceptedAt } ou ausente. */
export const DOC_AI_CONSENT_DOCUMENTS = 'ai_consent_documents';
