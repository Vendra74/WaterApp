import { Directory, File, Paths } from 'expo-file-system';
import { newId } from '@/domain/ids';
import type { HealthAttachment } from '@/domain/types';

/**
 * Anexos de "Minha saúde" (fotos de laudos, cartões de vacina, documentos). A foto escolhida é COPIADA para a
 * pasta do app: a URI da galeria pode deixar de valer, e assim o arquivo entra no backup do sistema.
 */
export const ATTACHMENTS_DIR = 'anexos-saude';

function attachmentsDir(): Directory {
  const dir = new Directory(Paths.document, ATTACHMENTS_DIR);
  dir.create({ idempotent: true, intermediates: true });
  return dir;
}

function extensionOf(uri: string, mimeType: string | null | undefined): string {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/heic') return 'heic';
  const m = /\.([a-zA-Z0-9]{3,4})(\?|$)/.exec(uri);
  return m?.[1]?.toLowerCase() ?? 'jpg';
}

/** Copia a imagem para a pasta do app e devolve o anexo pronto para gravar. */
export async function importAttachment(eventId: string, sourceUri: string, mimeType: string | null | undefined, caption = ''): Promise<HealthAttachment> {
  const id = newId('a-');
  const dest = new File(attachmentsDir(), `${id}.${extensionOf(sourceUri, mimeType)}`);
  await new File(sourceUri).copy(dest);
  return { id, eventId, uri: dest.uri, caption, createdAt: new Date().toISOString() };
}

/** Grava um anexo vindo do backup (base64) na pasta do app e devolve a URI. Substitui se já existir. */
export function writeAttachmentFromBase64(id: string, base64: string, mimeType: string): string {
  const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/heic' ? 'heic' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  const dest = new File(attachmentsDir(), `${id}.${ext}`);
  if (dest.exists) dest.delete();
  dest.create();
  dest.write(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)));
  return dest.uri;
}

/** Apaga o arquivo do anexo, se ainda existir (o registro no banco é apagado pelo chamador). */
export function deleteAttachmentFile(uri: string): void {
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // arquivo já removido ou inacessível: nada a fazer
  }
}
