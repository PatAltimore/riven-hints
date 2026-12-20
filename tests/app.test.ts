import { describe, expect, it } from 'vitest';
import { mergeBackup, parseBackup, serializeBackup } from '../src/backup';
import { findStop, islands } from '../src/data';
import {
  displayTitle, emptyProgress, parseProgress, resumeStop, revealNext, setStatus, solvedLabel, stopProgress,
} from '../src/progress';
import { matches } from '../src/search';

const KINDS = ['ready', 'where', 'notice', 'connect', 'answer'];

describe('island files', () => {
  const ids = islands.flatMap((i) => i.stops.map((s) => s.id));

  it('load in order with unique stop ids', () => {
    expect(islands.map((i) => i.id)).toEqual(['temple', 'jungle', 'boiler', 'survey', 'prison', 'endgame']);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('give every stop a ladder of 3 to 5 hints ending in the answer', () => {
    for (const stop of islands.flatMap((i) => i.stops)) {
      expect(stop.hints.length, stop.id).toBeGreaterThanOrEqual(3);
      expect(stop.hints.length, stop.id).toBeLessThanOrEqual(5);
      expect(stop.hints.map((h) => h.level)).toEqual(stop.hints.map((_, i) => i + 1));
      expect(stop.hints.every((h) => KINDS.includes(h.kind) && h.text)).toBe(true);
      expect(stop.hints.at(-1)!.kind).toBe('answer');
      expect(stop.needsFirst.every((id) => ids.includes(id))).toBe(true);
    }
  });
});

describe('progress', () => {
  it('marks a stop stuck on its first hint and remembers it', () => {
    const p = emptyProgress();
    revealNext(p, 'a', 5);
    expect(stopProgress(p, 'a')).toMatchObject({ status: 'stuck', hintsSeen: 1 });
    expect(resumeStop(p, () => true)).toBe('a');
  });

  it('records how far up the ladder you went, and resumes an earlier stuck stop', () => {
    const p = emptyProgress();
    setStatus(p, 'b', 'stuck');
    revealNext(p, 'a', 5);
    revealNext(p, 'a', 5);
    setStatus(p, 'a', 'solved');
    expect(solvedLabel(stopProgress(p, 'a'))).toBe('Solved with hint 2');
    expect(resumeStop(p, () => true)).toBe('b');
  });

  it('keeps later-island names vague until opened', () => {
    const { island, stop } = findStop('jungle-1')!;
    const named = { ...stop, vagueTitle: 'vague', title: 'real' };
    const p = emptyProgress();
    expect(displayTitle(p, island, named)).toBe('vague');
    p.stops[stop.id] = { status: 'not-started', hintsSeen: 0, opened: true };
    expect(displayTitle(p, island, named)).toBe('real');
  });

  it('survives damaged saves', () => {
    expect(parseProgress('nonsense')).toEqual(emptyProgress());
    expect(parseProgress({ stops: { a: { status: 'x', hintsSeen: 99 } } }).stops.a).toMatchObject({
      status: 'not-started', hintsSeen: 5,
    });
  });
});

describe('notes and backup', () => {
  const note = {
    id: 'n_1', island: 'jungle', stop: null, text: 'blue symbol', created: '2026-12-20',
    photo: new Blob([new Uint8Array([0, 1, 254, 255])], { type: 'image/png' }),
  };

  it('searches text and tags', () => {
    expect(matches(note, 'BLUE jungle', 'Jungle Island')).toBe(true);
    expect(matches(note, 'red', 'Jungle Island')).toBe(false);
  });

  it('round-trips progress, photos and symbols', async () => {
    const progress = emptyProgress();
    revealNext(progress, 'temple-1', 5);
    const symbols = [{ meaning: 'one', drawing: null }];
    const back = parseBackup(await serializeBackup({ progress, notes: [note], symbols }));
    expect(back.progress.stops['temple-1'].hintsSeen).toBe(1);
    expect(back.symbols).toEqual(symbols);
    expect(back.notes[0].photo!.type).toBe('image/png');
    expect([...new Uint8Array(await back.notes[0].photo!.arrayBuffer())]).toEqual([0, 1, 254, 255]);
  });

  it('never lowers progress or drops notes on import', () => {
    const mine = { progress: emptyProgress(), notes: [note], symbols: [] };
    setStatus(mine.progress, 'a', 'solved');
    const theirs = { progress: emptyProgress(), notes: [{ ...note, id: 'n_2' }], symbols: [] };
    setStatus(theirs.progress, 'a', 'stuck');
    const merged = mergeBackup(mine, theirs);
    expect(merged.progress.stops.a.status).toBe('solved');
    expect(merged.notes.map((n) => n.id)).toEqual(['n_1', 'n_2']);
  });

  it('rejects files that are not backups', () => {
    expect(() => parseBackup('{')).toThrow();
    expect(() => parseBackup('{"notes":[]}')).toThrow();
  });
});
