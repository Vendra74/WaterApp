import type { HealthEvent, HealthEventType, ISODate } from '../types';

/**
 * Rascunho de anotação de "Minha saúde" lido da foto de um documento de saúde (laudo, cartão de vacina,
 * relatório de alta, atestado). O modelo só TRANSCREVE; aqui normalizamos e validamos antes de qualquer
 * coisa chegar ao formulário. Nada é salvo sem a pessoa conferir campo a campo.
 */
export interface DocumentDraft {
  type: HealthEventType | null;
  date: ISODate | null;
  title: string;
  place: string;
  /** Resumo do que o documento registra (sem valores de resultado nem interpretação). */
  summary: string;
  readable: boolean;
  notes: string;
}

/** Tipos que a leitura pode devolver (os de medicamento são derivados do cadastro, nunca da foto). */
const READABLE_TYPES: HealthEventType[] = ['consultation', 'vaccine', 'surgery', 'exam', 'procedure', 'episode', 'other'];

const MAX_SHORT = 80;
const MAX_LONG = 600;

export function normalizeDocumentDraft(raw: unknown): DocumentDraft {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const type = typeof r.type === 'string' && (READABLE_TYPES as string[]).includes(r.type) ? (r.type as HealthEventType) : null;
  const title = text(r.title, MAX_SHORT);
  return {
    type,
    date: normalizeDate(r.date),
    title,
    place: text(r.place, MAX_SHORT),
    summary: text(r.summary, MAX_LONG),
    readable: r.readable === true && (title.length > 0 || type !== null),
    notes: text(r.notes, 300),
  };
}

/** Aplica o rascunho à anotação em edição. Só substitui campos que a foto preencheu. */
export function applyDocumentDraft(event: HealthEvent, draft: DocumentDraft): HealthEvent {
  return {
    ...event,
    type: draft.type ?? event.type,
    date: draft.date ?? event.date,
    title: draft.title || event.title,
    place: draft.place || event.place,
    note: draft.summary ? (event.note ? `${event.note}\n\n${draft.summary}` : draft.summary) : event.note,
    source: 'photo',
  };
}

export type DocumentDraftField = 'type' | 'date' | 'title' | 'place' | 'summary';

/** Quais campos a foto preencheu e quais faltam (a tela traduz os nomes). */
export function describeDocumentDraft(draft: DocumentDraft): { filled: DocumentDraftField[]; missing: DocumentDraftField[] } {
  const filled: DocumentDraftField[] = [];
  const missing: DocumentDraftField[] = [];
  const check = (ok: boolean, field: DocumentDraftField) => (ok ? filled : missing).push(field);
  check(draft.type !== null, 'type');
  check(draft.date !== null, 'date');
  check(draft.title.length > 0, 'title');
  check(draft.place.length > 0, 'place');
  check(draft.summary.length > 0, 'summary');
  return { filled, missing };
}

/** Aceita "YYYY-MM-DD" e também "DD/MM/YYYY" (documentos brasileiros); qualquer outra coisa vira null. */
function normalizeDate(v: unknown): ISODate | null {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  let y: number, m: number, d: number;
  let match = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (match) [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  else if ((match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s))) [y, m, d] = [Number(match[3]), Number(match[2]), Number(match[1])];
  else return null;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(y, m - 1, d);
  if (date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function text(v: unknown, max: number): string {
  return typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
}
