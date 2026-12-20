import type { Island, Progress, Status, Stop, StopProgress } from './types';

export const KEY = 'riven.progress';

export const emptyProgress = (): Progress => ({
  reachedIslands: [],
  stops: {},
  lastStop: null,
  hideSolved: false,
});

const STATUSES: Status[] = ['not-started', 'stuck', 'solved'];

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Turns anything (old save, hand-edited backup) into a valid Progress. */
export function parseProgress(raw: unknown): Progress {
  const out = emptyProgress();
  if (!isRecord(raw)) return out;
  if (Array.isArray(raw.reachedIslands)) {
    out.reachedIslands = raw.reachedIslands.filter((x): x is string => typeof x === 'string');
  }
  if (isRecord(raw.stops)) {
    for (const [id, v] of Object.entries(raw.stops)) {
      if (!isRecord(v)) continue;
      const seen = Number(v.hintsSeen);
      out.stops[id] = {
        status: STATUSES.includes(v.status as Status) ? (v.status as Status) : 'not-started',
        hintsSeen: Number.isInteger(seen) ? Math.min(Math.max(seen, 0), 5) : 0,
        opened: v.opened === true,
      };
    }
  }
  if (typeof raw.lastStop === 'string') out.lastStop = raw.lastStop;
  out.hideSolved = raw.hideSolved === true;
  return out;
}

export function loadProgress(): Progress {
  try {
    return parseProgress(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(p: Progress): void {
  localStorage.setItem(KEY, JSON.stringify(p));
}

export const stopProgress = (p: Progress, id: string): StopProgress =>
  p.stops[id] ?? { status: 'not-started', hintsSeen: 0 };

function update(p: Progress, id: string, change: Partial<StopProgress>): void {
  p.stops[id] = { ...stopProgress(p, id), ...change };
}

export function openStop(p: Progress, id: string): void {
  update(p, id, { opened: true });
  if (stopProgress(p, id).status === 'stuck') p.lastStop = id;
}

export function setStatus(p: Progress, id: string, status: Status): void {
  update(p, id, { status });
  if (status === 'stuck') p.lastStop = id;
}

/** Reveals the next hint. Hints only open in order, so there is no level argument. */
export function revealNext(p: Progress, id: string, total: number): void {
  const now = stopProgress(p, id);
  update(p, id, { hintsSeen: Math.min(now.hintsSeen + 1, total) });
  if (now.status === 'not-started') setStatus(p, id, 'stuck');
  else if (now.status === 'stuck') p.lastStop = id;
}

/** The stop "Pick up where I left off" should open, if any. */
export function resumeStop(p: Progress, known: (id: string) => boolean): string | null {
  const stuck = (id: string) => known(id) && p.stops[id]?.status === 'stuck';
  if (p.lastStop && stuck(p.lastStop)) return p.lastStop;
  return Object.keys(p.stops).find(stuck) ?? null;
}

export const isReached = (p: Progress, island: Island): boolean =>
  !island.hiddenUntilReached || p.reachedIslands.includes(island.id);

export const solvedCount = (p: Progress, island: Island): number =>
  island.stops.filter((s) => p.stops[s.id]?.status === 'solved').length;

export const displayTitle = (p: Progress, island: Island, stop: Stop): string =>
  island.hiddenUntilReached && !p.stops[stop.id]?.opened ? stop.vagueTitle : stop.title;

export function solvedLabel(s: StopProgress): string {
  if (s.status !== 'solved') return s.status === 'stuck' ? 'Stuck' : 'Not started';
  return s.hintsSeen === 0 ? 'Solved with no hints' : `Solved with hint ${s.hintsSeen}`;
}

/** Restoring a backup never lowers what is already on the phone. */
export function mergeProgress(mine: Progress, theirs: Progress): Progress {
  const stops = { ...mine.stops };
  for (const [id, t] of Object.entries(theirs.stops)) {
    const m = stopProgress(mine, id);
    stops[id] = {
      status: STATUSES[Math.max(STATUSES.indexOf(m.status), STATUSES.indexOf(t.status))],
      hintsSeen: Math.max(m.hintsSeen, t.hintsSeen),
      opened: Boolean(m.opened || t.opened),
    };
  }
  return {
    reachedIslands: [...new Set([...mine.reachedIslands, ...theirs.reachedIslands])],
    stops,
    lastStop: mine.lastStop ?? theirs.lastStop,
    hideSolved: mine.hideSolved,
  };
}
