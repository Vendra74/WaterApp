import { applyDocumentDraft, describeDocumentDraft, normalizeDocumentDraft } from '../records/documentDraft';
import { newHealthEvent } from '../records/timeline';

describe('rascunho de documento de saúde lido por foto', () => {
  it('normaliza uma resposta completa', () => {
    const d = normalizeDocumentDraft({
      type: 'exam', date: '2026-10-20', title: '  Hemograma   completo ', place: 'Laboratório Fleury', summary: 'Hemograma e glicemia em jejum.', readable: true, notes: '',
    });
    expect(d).toEqual({ type: 'exam', date: '2026-10-20', title: 'Hemograma completo', place: 'Laboratório Fleury', summary: 'Hemograma e glicemia em jejum.', readable: true, notes: '' });
  });

  it('aceita data brasileira e rejeita datas inválidas', () => {
    expect(normalizeDocumentDraft({ date: '20/10/2026' }).date).toBe('2026-10-20');
    expect(normalizeDocumentDraft({ date: '2026-10-20T10:00:00' }).date).toBe('2026-10-20');
    expect(normalizeDocumentDraft({ date: '2026-02-30' }).date).toBeNull();
    expect(normalizeDocumentDraft({ date: 'outubro de 2026' }).date).toBeNull();
    expect(normalizeDocumentDraft({ date: 20261020 }).date).toBeNull();
  });

  it('ignora tipos desconhecidos e os de medicamento (que vêm do cadastro)', () => {
    expect(normalizeDocumentDraft({ type: 'medication_started', readable: true, title: 'x' }).type).toBeNull();
    expect(normalizeDocumentDraft({ type: 'laudo' }).type).toBeNull();
    expect(normalizeDocumentDraft({ type: 'vaccine' }).type).toBe('vaccine');
  });

  it('"legível" exige readable=true e pelo menos título ou tipo', () => {
    expect(normalizeDocumentDraft({ readable: true }).readable).toBe(false);
    expect(normalizeDocumentDraft({ readable: true, type: 'exam' }).readable).toBe(true);
    expect(normalizeDocumentDraft({ readable: false, title: 'Hemograma' }).readable).toBe(false);
    expect(normalizeDocumentDraft(null).readable).toBe(false);
  });

  it('aplica só o que a foto preencheu e marca a origem como foto', () => {
    const base = newHealthEvent('e1', new Date('2026-11-29T12:00:00.000Z'), { type: 'consultation', date: '2026-11-29', title: 'Minha anotação', note: 'Já tinha isto.' });
    const draft = normalizeDocumentDraft({ type: 'exam', date: '', title: '', place: 'Hospital X', summary: 'Raio-X de tórax.', readable: true, notes: '' });
    const e = applyDocumentDraft(base, draft);
    expect(e).toMatchObject({ type: 'exam', date: '2026-11-29', title: 'Minha anotação', place: 'Hospital X', note: 'Já tinha isto.\n\nRaio-X de tórax.', source: 'photo' });
  });

  it('descreve campos lidos e faltantes', () => {
    const draft = normalizeDocumentDraft({ type: 'vaccine', date: '2026-04-20', title: 'Influenza', place: '', summary: '', readable: true, notes: 'Lote ilegível.' });
    expect(describeDocumentDraft(draft)).toEqual({ filled: ['type', 'date', 'title'], missing: ['place', 'summary'] });
  });
});
