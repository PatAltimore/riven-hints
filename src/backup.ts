import { mergeProgress, parseProgress } from './progress';
import type { Note, Progress, SymbolTile } from './types';

export interface Backup {
  progress: Progress;
  notes: Note[];
  symbols: SymbolTile[];
}

async function toDataUrl(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return `data:${blob.type || 'image/jpeg'};base64,${btoa(binary)}`;
}

function fromDataUrl(value: unknown): Blob | null {
  if (typeof value !== 'string') return null;
  const match = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]*)$/.exec(value);
  if (!match) return null;
  const binary = atob(match[2]);
  return new Blob([Uint8Array.from(binary, (c) => c.charCodeAt(0))], { type: match[1] });
}

export async function serializeBackup({ progress, notes, symbols }: Backup): Promise<string> {
  return JSON.stringify({
    app: 'riven-hints',
    version: 1,
    progress,
    notes: await Promise.all(
      notes.map(async (n) => ({ ...n, photo: n.photo ? await toDataUrl(n.photo) : null })),
    ),
    symbols: await Promise.all(
      symbols.map(async (s) => ({ ...s, drawing: s.drawing ? await toDataUrl(s.drawing) : null })),
    ),
  });
}

/** Throws with a readable message before anything is written. */
export function parseBackup(json: string): Backup {
  let data: any;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('That file is not a backup: it is not valid JSON.');
  }
  if (data?.app !== 'riven-hints' || data.version !== 1 || !Array.isArray(data.notes)) {
    throw new Error('That file is not a Riven Hints backup.');
  }
  const notes: Note[] = data.notes.map((n: any) => {
    if (typeof n?.id !== 'string' || typeof n.text !== 'string') {
      throw new Error('That backup has a damaged note, so nothing was imported.');
    }
    return {
      id: n.id,
      island: typeof n.island === 'string' ? n.island : 'temple',
      stop: typeof n.stop === 'string' ? n.stop : null,
      text: n.text,
      photo: fromDataUrl(n.photo),
      created: typeof n.created === 'string' ? n.created : '',
    };
  });
  const symbols: SymbolTile[] = (Array.isArray(data.symbols) ? data.symbols : []).map((s: any) => ({
    meaning: typeof s?.meaning === 'string' ? s.meaning : '',
    drawing: fromDataUrl(s?.drawing),
  }));
  return { progress: parseProgress(data.progress), notes, symbols };
}

/** Notes merge by id; a symbol tile already filled in here is left alone. */
export function mergeBackup(mine: Backup, theirs: Backup): Backup {
  const notes = new Map(mine.notes.map((n) => [n.id, n]));
  for (const n of theirs.notes) notes.set(n.id, n);
  const length = Math.max(mine.symbols.length, theirs.symbols.length);
  const symbols = Array.from({ length }, (_, i) => ({
    meaning: mine.symbols[i]?.meaning || theirs.symbols[i]?.meaning || '',
    drawing: mine.symbols[i]?.drawing ?? theirs.symbols[i]?.drawing ?? null,
  }));
  return { progress: mergeProgress(mine.progress, theirs.progress), notes: [...notes.values()], symbols };
}
