import { del, entries, get, set } from 'idb-keyval';
import type { Note, SymbolTile } from './types';

const NOTE = 'note:';
const SYMBOLS = 'symbols';

export async function allNotes(): Promise<Note[]> {
  const all = await entries<string, Note>();
  return all
    .filter(([key]) => String(key).startsWith(NOTE))
    .map(([, note]) => note)
    .sort((a, b) => b.created.localeCompare(a.created) || b.id.localeCompare(a.id));
}

export const getNote = (id: string) => get<Note>(NOTE + id);
export const saveNote = (note: Note) => set(NOTE + note.id, note);
export const deleteNote = (id: string) => del(NOTE + id);
export const newNoteId = () => `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

export const loadSymbols = async (): Promise<SymbolTile[]> => (await get<SymbolTile[]>(SYMBOLS)) ?? [];
export const saveSymbols = (tiles: SymbolTile[]) => set(SYMBOLS, tiles);
