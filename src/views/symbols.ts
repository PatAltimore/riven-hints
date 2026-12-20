import { blobUrl, h } from '../dom';
import { loadSymbols, saveSymbols } from '../notes';
import { sketchPad } from '../sketch';
import type { SymbolTile } from '../types';
import { header, type View } from './common';

const START = 25;
const blank = (): SymbolTile => ({ meaning: '', drawing: null });

export async function symbolsView(): Promise<View> {
  const tiles = await loadSymbols();
  while (tiles.length < START) tiles.push(blank());
  const grid = h('div', { class: 'grid' });
  const editor = h('div', {});

  const edit = (index: number) => {
    const tile = tiles[index];
    const pad = sketchPad(tile.drawing);
    const meaning = h('input', { type: 'text', value: tile.meaning, placeholder: 'What does it mean?', 'aria-label': 'Meaning' });
    const close = () => { editor.replaceChildren(); grid.hidden = false; drawGrid(); };
    const save = async () => {
      tiles[index] = { meaning: meaning.value.trim(), drawing: pad.isDirty() ? await pad.save() : tile.drawing };
      await saveSymbols(tiles);
      close();
    };
    grid.hidden = true;
    editor.replaceChildren(
      h('h2', {}, `Tile ${index + 1}`),
      pad.element,
      meaning,
      h('button', { type: 'button', class: 'primary', onclick: save }, 'Save tile'),
      h('button', { type: 'button', class: 'quiet', onclick: close }, 'Cancel'),
    );
  };

  function drawGrid() {
    const add = () => { tiles.push(blank()); drawGrid(); };
    grid.replaceChildren(
      ...tiles.map((tile, i) =>
        h(
          'button',
          { type: 'button', class: 'tile', 'aria-label': `Tile ${i + 1}: ${tile.meaning || 'blank'}`, onclick: () => edit(i) },
          tile.drawing && h('img', { src: blobUrl(tile.drawing), alt: '' }),
          h('span', {}, tile.meaning),
        ),
      ),
      h('button', { type: 'button', class: 'tile', onclick: add }, '+ Tile'),
    );
  }
  drawGrid();

  return [
    header('Symbol sheet', { href: '#/notebook', label: 'Notebook' }),
    h('p', { class: 'muted' }, 'Tap a tile to draw a symbol and write what it means.'),
    grid,
    editor,
  ];
}
