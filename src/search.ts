import type { Note } from './types';

/** Every word typed must appear in the note's text or its tags. */
export function matches(note: Note, query: string, tags: string): boolean {
  const haystack = `${note.text} ${tags}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).every((word) => haystack.includes(word));
}
