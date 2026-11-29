import { buildBackupFile, completeMedication, parseBackup, summarizeBackup, type BackupData } from '../backup/format';
import { newHealthEvent } from '../records/timeline';
import { makeMedication, makeProfile, makeSettings } from './fixtures';

const empty: BackupData = {
  profile: null, hydrationSettings: null, recordsSettings: null, hydrationLogs: [], medications: [], medicationOccurrences: [], emergencyContacts: [], healthEvents: [], healthAttachments: [],
};

describe('arquivo de backup', () => {
  it('gera e lê de volta um backup completo', () => {
    const data: BackupData = {
      ...empty,
      profile: makeProfile(),
      hydrationSettings: makeSettings(),
      recordsSettings: { enabled: true },
      medications: [makeMedication()],
      emergencyContacts: [{ id: 'c1', name: 'Filha', phone: '11999990000', relationship: 'filha' }],
      healthEvents: [newHealthEvent('e1', new Date('2026-11-01T12:00:00.000Z'), { type: 'vaccine', date: '2026-04-20', title: 'Gripe' })],
      healthAttachments: [{ id: 'a1', eventId: 'e1', uri: 'file:///x.jpg', caption: '', createdAt: '2026-11-01T12:00:00.000Z', base64: 'AAAA', mimeType: 'image/jpeg' }],
    };
    const text = JSON.stringify(buildBackupFile('Cuidar', '2026-11-29T12:00:00.000Z', data));
    const r = parseBackup(text);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.skipped).toBe(0);
    expect(r.backup.data).toEqual(data);
    expect(summarizeBackup(r.backup)).toEqual({ medications: 1, hydrationLogs: 0, healthEvents: 1, attachments: 1, contacts: 1, hasProfile: true });
  });

  it('rejeita o que não é backup do Cuidar', () => {
    expect(parseBackup('não é json')).toEqual({ ok: false, reason: 'invalid_json' });
    expect(parseBackup('{"app":"Cuidar","profile":{}}')).toEqual({ ok: false, reason: 'not_backup' }); // exportação antiga, sem "format"
    expect(parseBackup(JSON.stringify({ format: 'cuidar-backup', version: 99, data: {} }))).toEqual({ ok: false, reason: 'newer_version' });
  });

  it('descarta itens malformados um a um, sem derrubar o resto', () => {
    const text = JSON.stringify({
      format: 'cuidar-backup', version: 1, app: 'Cuidar', exportedAt: 'x',
      data: {
        medications: [makeMedication(), { id: 'sem-nome' }, 'texto'],
        healthEvents: [{ id: 'e1', type: 'tipo-inventado', date: '2026-01-01', title: '', createdAt: 'a', updatedAt: 'b' }],
        profile: { nome: 'sem id' },
        recordsSettings: { enabled: 'sim' },
      },
    });
    const r = parseBackup(text);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.backup.data.medications).toHaveLength(1);
    expect(r.backup.data.healthEvents).toHaveLength(0);
    expect(r.backup.data.profile).toBeNull();
    expect(r.backup.data.recordsSettings).toBeNull();
    expect(r.skipped).toBe(3);
  });

  it('completa medicamentos de versões antigas', () => {
    const old = { ...makeMedication() } as Record<string, unknown>;
    delete old.stopReason;
    delete old.intervalDays;
    expect(completeMedication(old as never)).toMatchObject({ stopReason: '', intervalDays: null });
  });
});
