import { mergeBackup, parseBackup, serializeBackup, type Backup } from '../backup';
import { h } from '../dom';
import { allNotes, loadSymbols, saveNote, saveSymbols } from '../notes';
import { loadProgress, saveProgress } from '../progress';
import { header, type View } from './common';

const current = async (): Promise<Backup> => ({
  progress: loadProgress(),
  notes: await allNotes(),
  symbols: await loadSymbols(),
});

const today = () => new Date().toLocaleDateString('en-CA');

const buildFile = async () =>
  new File([await serializeBackup(await current())], `riven-backup-${today()}.json`, { type: 'application/json' });

export async function backupView(): Promise<View> {
  const status = h('p', { role: 'status' });
  const storage = h('p', { class: 'muted' });
  void navigator.storage?.persisted?.().then((kept) => {
    storage.textContent = kept
      ? 'Your browser has agreed to keep this app’s data.'
      : 'Your browser may clear this data if the app goes unused, so export a backup now and then.';
  });

  // Built ahead of the tap: iOS only opens the share sheet straight from a tap.
  let file = await buildFile();

  const exportFile = async () => {
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        status.textContent = 'Backup shared.';
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    const url = URL.createObjectURL(file);
    h('a', { href: url, download: file.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    status.textContent = `Saved ${file.name}.`;
  };

  const importFile = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const picked = input.files?.[0];
    if (!picked) return;
    try {
      const merged = mergeBackup(await current(), parseBackup(await picked.text()));
      for (const note of merged.notes) await saveNote(note);
      await saveSymbols(merged.symbols);
      saveProgress(merged.progress);
      file = await buildFile();
      status.textContent = `Imported. You now have ${merged.notes.length} notes.`;
    } catch (err) {
      status.textContent = (err as Error).message;
    }
    input.value = '';
  };

  return [
    header('Backup'),
    h('p', {}, 'One file holds your progress, notes, pictures and symbol sheet. It stays with you.'),
    storage,
    h('button', { type: 'button', class: 'primary', onclick: exportFile }, 'Export backup'),
    h('label', { class: 'button secondary' }, 'Import backup',
      h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: importFile })),
    h('p', { class: 'muted' }, 'Importing adds to what is here. It never lowers your progress; a note that exists in both takes the backup’s version.'),
    status,
  ];
}
