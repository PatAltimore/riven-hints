import { islandById } from '../data';
import { h } from '../dom';
import { displayTitle, isReached, loadProgress, solvedCount, solvedLabel, stopProgress } from '../progress';
import { copyPromptButton, header, type View } from './common';

export function islandView(id: string): View | null {
  const p = loadProgress();
  const island = islandById(id);
  if (!island || !isReached(p, island)) return null;

  return [
    header(island.name, { href: '#/', label: 'Islands' }),
    h('p', { class: 'muted' }, `${solvedCount(p, island)} of ${island.stops.length} solved. Pick the spot where you’re stuck.`),
    h(
      'ul',
      { class: 'cards' },
      island.stops.map((stop) => {
        const state = stopProgress(p, stop.id);
        return h(
          'li',
          {},
          h(
            'a',
            { class: `card ${state.status}`, href: `#/stop/${stop.id}` },
            h('strong', {}, displayTitle(p, island, stop)),
            h('span', {}, solvedLabel(state)),
          ),
        );
      }),
    ),
    copyPromptButton(island.name),
  ];
}
