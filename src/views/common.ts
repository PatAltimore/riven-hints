import { h } from '../dom';

export type View = Node | Node[];

export const header = (title: string, back?: { href: string; label: string }) =>
  h('header', {}, back && h('a', { class: 'back', href: back.href }, `‹ ${back.label}`), h('h1', {}, title));

export function copyPromptButton(islandName: string): HTMLButtonElement {
  const text =
    `I’m playing the original 1997 Riven on ${islandName} and I’m stuck at this spot. ` +
    'Give me the smallest hint first, and don’t spoil anything I didn’t ask about.';
  const button = h('button', { type: 'button', class: 'quiet' }, 'Copy a prompt for Claude');
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = 'Copied. Paste it into Claude with your screenshot.';
    } catch {
      button.replaceWith(h('textarea', { readOnly: true, rows: 4, value: text }));
    }
  });
  return button;
}

/** A button that asks once more, in place, before doing anything. */
export function confirmButton(label: string, question: string, yes: string, action: () => void): HTMLElement {
  const wrap = h('div', { class: 'confirm' });
  const ask = () =>
    wrap.replaceChildren(
      h('p', {}, question),
      h('button', { type: 'button', class: 'primary', onclick: action }, yes),
      h('button', { type: 'button', class: 'quiet', onclick: reset }, 'Cancel'),
    );
  const reset = () =>
    wrap.replaceChildren(h('button', { type: 'button', class: 'secondary', onclick: ask }, label));
  reset();
  return wrap;
}
