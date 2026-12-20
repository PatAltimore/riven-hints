export type HintKind = 'ready' | 'where' | 'notice' | 'connect' | 'answer';

export interface Hint {
  level: number;
  kind: HintKind;
  text: string;
}

export interface Stop {
  id: string;
  title: string;
  vagueTitle: string;
  needsFirst: string[];
  hints: Hint[];
}

export interface Island {
  id: string;
  name: string;
  order: number;
  hiddenUntilReached: boolean;
  stops: Stop[];
}

export type Status = 'not-started' | 'stuck' | 'solved';

export interface StopProgress {
  status: Status;
  hintsSeen: number;
  opened?: boolean;
}

export interface Progress {
  reachedIslands: string[];
  stops: Record<string, StopProgress>;
  lastStop: string | null;
  hideSolved: boolean;
}

export interface Note {
  id: string;
  island: string;
  stop: string | null;
  text: string;
  photo: Blob | null;
  created: string;
}

export interface SymbolTile {
  meaning: string;
  drawing: Blob | null;
}
