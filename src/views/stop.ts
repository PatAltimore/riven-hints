import { findStop } from '../data';
import { h } from '../dom';
import {
  displayTitle, isReached, loadProgress, openStop, revealNext, saveProgress, setStatus, solvedLabel, stopProgress,
} from '../progress';
import type { Hint, HintKind, Progress, Status, Stop } from '../types';
import { confirmButton, copyPromptButton, header, type View } from './common';

const LABELS: Record<HintKind, string> = {
  ready: 'Are you ready?',
  where: 'Where to look',
  notice: 'What to notice',
  connect: 'How it connects',
  answer: 'Full answer',
};

/** Names what to solve first without giving away anything still hidden. */
function prerequisites(p: Progress, stop: Stop): HTMLElement | null {
  if (!stop.needsFirst.length) return null;
  return h(
    'ul',
    { class: 'needs' },
    stop.needsFirst.map((id) => {
      const found = findStop(id);
      if (!found || !isReached(p, found.island)) {
        return h('li', {}, 'Something on an island you haven’t reached yet');
      }
      const done = p.stops[id]?.status === 'solved' ? 'solved' : 'not solved yet';
      return h('li', {}, h('a', { href: `#/stop/${id}` }, displayTitle(p, found.island, found.stop)), ` (${done})`);
    }),
  );
}

export function stopView(id: string): View | null {
  const found = findStop(id);
  const first = loadProgress();
  if (!found || !isReached(first, found.island)) return null;
  const { island, stop } = found;
  openStop(first, id);
  saveProgress(first);

  const root = h('div', {});
  // The answer is covered again on every visit, so reopening a stop never flashes it.
  let showAnswer = false;

  const change = (fn: (p: Progress) => void) => {
    const p = loadProgress();
    fn(p);
    saveProgress(p);
    draw();
  };

  const reveal = () => {
    showAnswer = true;
    change((p) => revealNext(p, id, stop.hints.length));
  };

  const hintCard = (hint: Hint, p: Progress): HTMLElement => {
    const seen = stopProgress(p, id).hintsSeen;
    const title = h('h2', {}, `${hint.level}. ${LABELS[hint.kind]}`);
    const isAnswer = hint.kind === 'answer';
    if (hint.level <= seen && (!isAnswer || showAnswer)) {
      return h('li', { class: 'hint open' }, title, h('p', {}, hint.text), hint.kind === 'ready' && prerequisites(p, stop));
    }
    // Hidden hints keep their text out of the page entirely; the blur is a stand-in.
    const cover = h('p', { class: 'blur', 'aria-hidden': 'true' }, '●●●●● ●●● ●●●●●●● ●●●● ●●●●●●');
    let action: HTMLElement | null = null;
    if (hint.level <= seen) {
      action = h('button', { type: 'button', class: 'secondary', onclick: () => { showAnswer = true; draw(); } }, 'Show the answer again');
    } else if (hint.level === seen + 1) {
      action = isAnswer
        ? confirmButton('Show the full answer', 'Are you sure? This gives away the whole solution.', 'Yes, show it', reveal)
        : h('button', { type: 'button', class: 'primary', onclick: reveal }, hint.level === 1 ? 'Show the first hint' : 'Show this hint');
    }
    return h('li', { class: 'hint locked' }, title, cover, action);
  };

  function draw() {
    const p = loadProgress();
    const state = stopProgress(p, id);
    const option = (status: Status, label: string) =>
      h(
        'button',
        {
          type: 'button',
          'aria-pressed': String(state.status === status),
          onclick: () => change((now) => setStatus(now, id, status)),
        },
        label,
      );
    root.replaceChildren(
      header(displayTitle(p, island, stop), { href: `#/island/${island.id}`, label: island.name }),
      h('div', { class: 'segmented', role: 'group', 'aria-label': 'Status' },
        option('not-started', 'Not started'), option('stuck', 'Stuck'), option('solved', 'Solved')),
      h('p', { class: 'muted' }, state.status === 'solved' ? solvedLabel(state) : `${state.hintsSeen} of ${stop.hints.length} hints seen`),
      h('ol', { class: 'ladder' }, stop.hints.map((hint) => hintCard(hint, p))),
      h('a', { class: 'button quiet', href: `#/note/new/${island.id}/${stop.id}` }, 'Add a note about this spot'),
      copyPromptButton(island.name),
    );
  }

  draw();
  return root;
}
