import { registerSW } from 'virtual:pwa-register';
import { h, releaseBlobUrls } from './dom';
import './style.css';
import { backupView } from './views/backup';
import type { View } from './views/common';
import { homeView } from './views/home';
import { islandView } from './views/island';
import { noteView, notebookView } from './views/notebook';
import { stopView } from './views/stop';
import { symbolsView } from './views/symbols';

const app = document.getElementById('app')!;
const tabs = document.getElementById('tabs')!;

const TABS = [
  { href: '#/', label: 'Hints', routes: ['', 'island', 'stop'] },
  { href: '#/notebook', label: 'Notebook', routes: ['notebook', 'note', 'symbols'] },
  { href: '#/backup', label: 'Backup', routes: ['backup'] },
];

async function route([page = '', a, b, c]: string[]): Promise<View | null> {
  switch (page) {
    case '': return homeView(() => void render());
    case 'island': return islandView(a);
    case 'stop': return stopView(a);
    case 'notebook': return notebookView();
    case 'note': return noteView(a, b, c);
    case 'symbols': return symbolsView();
    case 'backup': return backupView();
    default: return null;
  }
}

let latest = 0;

async function render(): Promise<void> {
  const ticket = ++latest;
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  releaseBlobUrls();
  let view: View | null;
  try {
    view = await route(parts);
  } catch (error) {
    console.error(error);
    view = h('p', { class: 'error' }, 'Something went wrong reading your saved data. Reload to try again.');
  }
  if (ticket !== latest) return;
  if (view === null) {
    location.replace('#/');
    return;
  }
  app.replaceChildren(...[view].flat());
  tabs.replaceChildren(
    ...TABS.map((t) =>
      h('a', { href: t.href, 'aria-current': t.routes.includes(parts[0]) ? 'page' : undefined }, t.label),
    ),
  );
}

addEventListener('hashchange', () => {
  window.scrollTo(0, 0);
  void render();
});
void render();

// Ask the browser not to evict notes and progress.
void navigator.storage?.persist?.().catch(() => {});

// Updates wait for a tap, so a half-written note is never reloaded away.
const update = registerSW({
  onNeedRefresh() {
    document.body.append(
      h('button', { type: 'button', class: 'update', onclick: () => void update(true) }, 'Update available. Tap to reload.'),
    );
  },
});
