import { getDb } from '@/data/db';
import { DOC_AI_CONSENT_DOCUMENTS, getDocument, setDocument } from '@/data/repositories/documents';
import { normalizeDocumentDraft, type DocumentDraft } from '@/domain/records/documentDraft';
import { strings } from '@/i18n';
import { invokeReader, isPrescriptionReadingAvailable } from './prescriptionReader';

/**
 * Leitura de documentos de saúde por foto (laudo, cartão de vacina, relatório de alta, atestado) para
 * preencher uma anotação de "Minha saúde". Usa a mesma Edge Function da receita, em modo "documento".
 * Consentimento próprio: documentos de saúde são mais sensíveis do que uma receita.
 */
export const consentTextDocuments = (): string => strings().records.read.consent;

export const isDocumentReadingAvailable = (): boolean => isPrescriptionReadingAvailable();

export async function hasDocumentConsent(): Promise<boolean> {
  const doc = await getDocument<{ acceptedAt: string }>(await getDb(), DOC_AI_CONSENT_DOCUMENTS);
  return !!doc?.acceptedAt;
}

export async function setDocumentConsent(accepted: boolean): Promise<void> {
  await setDocument(await getDb(), DOC_AI_CONSENT_DOCUMENTS, accepted ? { acceptedAt: new Date().toISOString() } : {});
}

export type ReadDocumentResult = { ok: true; draft: DocumentDraft } | { ok: false; error: string };

export async function readDocumentPhoto(imageBase64: string, mediaType = 'image/jpeg'): Promise<ReadDocumentResult> {
  const s = strings();
  if (!(await hasDocumentConsent())) return { ok: false, error: s.prescription.consentRequired };
  const r = await invokeReader('documento', imageBase64, mediaType);
  if (!r.ok) return r;
  const draft = normalizeDocumentDraft(r.draft);
  if (!draft.readable) return { ok: false, error: draft.notes || s.records.read.notIdentified };
  return { ok: true, draft };
}
