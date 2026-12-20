import { findStop, islandById, islands } from '../data';
import { blobUrl, h } from '../dom';
import { shrinkPhoto } from '../image';
import { allNotes, deleteNote, getNote, newNoteId, saveNote } from '../notes';
import { displayTitle, isReached, loadProgress } from '../progress';
import { matches } from '../search';
import { sketchPad } from '../sketch';
import type { Note } from '../types';
import { confirmButton, header, type View } from './common';

// Remembered while the app is open, so returning to the list keeps your filter.
let query = '';
let filter = '';

function tags(note: Note): string {
  const p = loadProgress();
  const island = islandById(note.island);
  const found = note.stop ? findStop(note.stop) : undefined;
  return [island?.name, found && displayTitle(p, found.island, found.stop)].filter(Boolean).join(' · ');
}

/** Islands you can tag with: the ones reached, plus any a note already uses. */
function islandOptions(selected: string) {
  const p = loadProgress();
  return islands
    .filter((i) => isReached(p, i) || i.id === selected)
    .map((i) => h('option', { value: i.id, selected: i.id === selected }, i.name));
}

export async function notebookView(): Promise<View> {
  const notes = await allNotes();
  const list = h('ul', { class: 'cards' });
  const draw = () => {
    const found = notes.filter((n) => (!filter || n.island === filter) && matches(n, query, tags(n)));
    list.replaceChildren(
      ...found.map((note) =>
        h(
          'li',
          {},
          h(
            'a',
            { class: 'card note', href: `#/note/${note.id}` },
            h('span', {}, `${tags(note)} · ${note.created}`),
            note.text && h('p', { class: 'excerpt' }, note.text),
            note.photo && h('img', { src: blobUrl(note.photo), alt: 'Attached picture' }),
          ),
        ),
      ),
    );
    if (!found.length) list.append(h('li', { class: 'muted' }, notes.length ? 'No notes match.' : 'No notes yet.'));
  };
  draw();

  return [
    header('Notebook'),
    h('a', { class: 'button primary', href: '#/note/new' }, 'New note'),
    h('a', { class: 'button secondary', href: '#/symbols' }, 'Symbol sheet'),
    h('input', {
      type: 'search', placeholder: 'Search notes', 'aria-label': 'Search notes', value: query,
      oninput: (e: Event) => { query = (e.target as HTMLInputElement).value; draw(); },
    }),
    h(
      'select',
      { 'aria-label': 'Filter by island', onchange: (e: Event) => { filter = (e.target as HTMLSelectElement).value; draw(); } },
      h('option', { value: '' }, 'All islands'),
      islandOptions(filter),
    ),
    list,
  ];
}

export async function noteView(id: string, presetIsland?: string, presetStop?: string): Promise<View | null> {
  const existing = id === 'new' ? undefined : await getNote(id);
  if (id !== 'new' && !existing) return null;
  const note: Note = existing ?? {
    id: newNoteId(),
    island: islandById(presetIsland ?? '')?.id ?? (filter || islands[0].id),
    stop: presetStop && findStop(presetStop) ? presetStop : null,
    text: '',
    photo: null,
    created: new Date().toLocaleDateString('en-CA'),
  };

  const text = h('textarea', { rows: 6, value: note.text, placeholder: 'What did you find?', 'aria-label': 'Note text' });
  const stopSelect = h('select', { 'aria-label': 'Sticking point' });
  const fillStops = () => {
    const p = loadProgress();
    const island = islandById(islandSelect.value)!;
    stopSelect.replaceChildren(
      h('option', { value: '' }, 'No particular sticking point'),
      ...island.stops.map((s) => h('option', { value: s.id, selected: s.id === note.stop }, displayTitle(p, island, s))),
    );
  };
  const islandSelect = h('select', { 'aria-label': 'Island', onchange: fillStops }, islandOptions(note.island));
  fillStops();

  let photo = note.photo;
  let pad: ReturnType<typeof sketchPad> | null = null;
  const error = h('p', { class: 'error', role: 'alert' });
  const picture = h('div', {});
  const pick = async (e: Event) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      photo = await shrinkPhoto(file);
      error.textContent = '';
      drawPicture();
    } catch {
      error.textContent = 'That picture could not be read.';
    }
  };
  const drawPicture = () => {
    pad = null;
    const remove = () => { photo = null; drawPicture(); };
    const sketch = () => { pad = sketchPad(); picture.replaceChildren(pad.element); };
    picture.replaceChildren(
      ...(photo
        ? [
            h('img', { src: blobUrl(photo), alt: 'Attached picture' }),
            h('button', { type: 'button', class: 'quiet', onclick: remove }, 'Remove picture'),
          ]
        : [
            h('label', { class: 'button secondary' }, 'Add a photo',
              h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: pick })),
            h('button', { type: 'button', class: 'secondary', onclick: sketch }, 'Draw a sketch'),
          ]),
    );
  };
  drawPicture();

  const save = async () => {
    try {
      const drawn = pad ? await pad.save() : null;
      const next: Note = {
        ...note,
        island: islandSelect.value,
        stop: stopSelect.value || null,
        text: text.value.trim(),
        photo: drawn ?? photo,
      };
      if (!next.text && !next.photo) {
        error.textContent = 'Write something or add a picture first.';
        return;
      }
      await saveNote(next);
      location.hash = '#/notebook';
    } catch {
      error.textContent = 'Saving failed. Your phone may be out of storage.';
    }
  };
  const remove = async () => {
    await deleteNote(note.id);
    location.hash = '#/notebook';
  };

  return [
    header(existing ? 'Edit note' : 'New note', { href: '#/notebook', label: 'Notebook' }),
    islandSelect,
    stopSelect,
    text,
    picture,
    error,
    h('button', { type: 'button', class: 'primary', onclick: save }, 'Save note'),
    ...(existing ? [confirmButton('Delete note', 'Delete this note for good?', 'Yes, delete it', remove)] : []),
  ];
}
