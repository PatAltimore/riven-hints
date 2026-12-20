import type { Island, Stop } from './types';

// Bundled at build time, so every island is available offline.
const files = import.meta.glob<Island>('../data/*.json', { eager: true, import: 'default' });

export const islands: Island[] = Object.values(files).sort((a, b) => a.order - b.order);

export const islandById = (id: string): Island | undefined => islands.find((i) => i.id === id);

export function findStop(id: string): { island: Island; stop: Stop } | undefined {
  for (const island of islands) {
    const stop = island.stops.find((s) => s.id === id);
    if (stop) return { island, stop };
  }
  return undefined;
}
