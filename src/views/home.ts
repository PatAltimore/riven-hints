import { findStop, islands } from '../data';
import { h } from '../dom';
import { isReached, loadProgress, resumeStop, saveProgress, solvedCount } from '../progress';
import { header, type View } from './common';

export function homeView(rerender: () => void): View {
  const p = loadProgress();
  const resume = resumeStop(p, (id) => Boolean(findStop(id)));
  const reached = islands.filter((i) => isReached(p, i));
  const unreached = islands.filter((i) => !isReached(p, i));
  const shown = reached.filter((i) => !p.hideSolved || solvedCount(p, i) < i.stops.length);

  const reach = (id: string) => {
    const now = loadProgress();
    now.reachedIslands.push(id);
    saveProgress(now);
    rerender();
  };

  return [
    header('Riven hints'),
    resume ? h('a', { class: 'button primary', href: `#/stop/${resume}` }, 'Pick up where I left off') : null,
    h(
      'ul',
      { class: 'cards' },
      shown.map((island) =>
        h(
          'li',
          {},
          h(
            'a',
            { class: 'card', href: `#/island/${island.id}` },
            h('strong', {}, island.name),
            h('span', {}, `${solvedCount(p, island)} of ${island.stops.length} solved`),
          ),
        ),
      ),
    ),
    h(
      'label',
      { class: 'switch' },
      h('input', {
        type: 'checkbox',
        checked: p.hideSolved,
        onchange: (e: Event) => {
          const now = loadProgress();
          now.hideSolved = (e.target as HTMLInputElement).checked;
          saveProgress(now);
          rerender();
        },
      }),
      'Hide solved islands',
    ),
    unreached.length
      ? h(
          'details',
          {},
          h('summary', {}, 'Reached somewhere new?'),
          h(
            'ul',
            { class: 'cards' },
            unreached.map((island) =>
              h(
                'li',
                { class: 'card' },
                h('strong', {}, island.name),
                h('button', { type: 'button', class: 'secondary', onclick: () => reach(island.id) }, 'I’ve reached this island'),
              ),
            ),
          ),
        )
      : null,
  ].filter((n) => n !== null);
}
