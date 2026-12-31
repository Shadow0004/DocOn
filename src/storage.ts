import { open, save } from '@tauri-apps/plugin-dialog';
import { BaseDirectory, exists, mkdir, readFile, readTextFile, writeFile, writeTextFile } from '@tauri-apps/plugin-fs';
import { basename } from '@tauri-apps/api/path';

export type Doc = { id: string; name: string; uri?: string; bytes: Uint8Array };
export type Recent = Omit<Doc, 'bytes'>;
const base = { baseDir: BaseDirectory.AppData };
const filters = [{ name: 'Word document', extensions: ['docx'] }];
const nameOf = async (uri: string) => basename(uri).catch(() => 'Document.docx');

export async function recents(): Promise<Recent[]> {
  try { return JSON.parse(await readTextFile('recents.json', base)); } catch { return []; }
}
// Android can revoke access to picked files, so each recent keeps a private copy.
export async function remember({ bytes, ...doc }: Doc) {
  if (!(await exists('docs', base))) await mkdir('docs', { ...base, recursive: true });
  await writeFile(`docs/${doc.id}.docx`, bytes, base);
  const rest = (await recents()).filter(r => r.id !== doc.id);
  await writeTextFile('recents.json', JSON.stringify([doc, ...rest].slice(0, 30)), base);
}
export async function pick(): Promise<Doc | null> {
  const uri = await open({ multiple: false, filters });
  if (!uri) return null;
  const known = (await recents()).find(r => r.uri === uri);
  const doc = { id: known?.id ?? crypto.randomUUID(), name: await nameOf(uri), uri, bytes: await readFile(uri) };
  await remember(doc);
  return doc;
}
export async function reopen(r: Recent): Promise<Doc> {
  if (r.uri) {
    try {
      const bytes = await readFile(r.uri);
      await writeFile(`docs/${r.id}.docx`, bytes, base).catch(() => {});
      return { ...r, bytes };
    } catch {
      // Fall back to private AppData copy if external URI permission was revoked or file moved.
    }
  }
  return { ...r, bytes: await readFile(`docs/${r.id}.docx`, base) };
}

const isPermissionError = (err: unknown) =>
  /Permission Denial|MANAGE_DOCUMENTS|grantUriPermission/i.test(String(err));

async function writeAndVerify(uri: string, bytes: Uint8Array) {
  await writeFile(uri, bytes);
  const back = await readFile(uri); // verify what reached storage
  if (back.length !== bytes.length || back.some((b, i) => b !== bytes[i])) throw new Error('Saved file does not match');
}

export async function saveDoc(doc: Doc, bytes: Uint8Array, saveAs: boolean): Promise<Doc | null> {
  await remember({ ...doc, bytes }); // recovery copy first
  let uri = saveAs ? undefined : doc.uri;
  if (!uri) uri = (await save({ defaultPath: doc.name, filters })) ?? undefined;
  if (!uri) return null;
  try {
    await writeAndVerify(uri, bytes);
  } catch (e) {
    if (saveAs || !doc.uri || !isPermissionError(e)) throw e;
    uri = (await save({ defaultPath: doc.name, filters })) ?? undefined;
    if (!uri) return null;
    await writeAndVerify(uri, bytes);
  }
  const next = { ...doc, uri, name: await nameOf(uri), bytes };
  await remember(next);
  return next;
}
