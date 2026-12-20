// One-off: writes the starter island files. Refuses to overwrite hints you have written.
import { existsSync, writeFileSync } from 'node:fs';

const KINDS = ['ready', 'where', 'notice', 'connect', 'answer'];
const hints = (label) =>
  KINDS.map((kind, i) => ({
    level: i + 1,
    kind,
    text: `Placeholder ${kind} hint for “${label}”. Replace this in data/.`,
  }));
const stop = (id, title, vagueTitle, needsFirst = []) => ({ id, title, vagueTitle, needsFirst, hints: hints(title) });

const islands = [
  ['temple', 'Temple Island', 8, false, [
    ['The rotating room', 'A room that moves'],
    ['The strange device near the cage', 'An odd machine'],
  ]],
  ['jungle', 'Jungle Island', 9, true, []],
  ['boiler', 'Boiler Island', 3, true, []],
  ['survey', 'Survey Island', 4, true, []],
  ['prison', 'Prison Island and side Ages', 3, true, []],
  ['endgame', 'Endgame', 1, true, []],
];

islands.forEach(([id, name, count, hidden, named], index) => {
  const file = new URL(`../data/${id}.json`, import.meta.url);
  if (existsSync(file)) return console.log(`kept ${id}.json`);
  const stops = Array.from({ length: count }, (_, i) => {
    const [title, vague] = named[i] ?? [`Sticking point ${i + 1}`, `Sticking point ${i + 1}`];
    return stop(`${id}-${i + 1}`, title, vague);
  });
  const island = { id, name, order: index + 1, hiddenUntilReached: hidden, stops };
  writeFileSync(file, JSON.stringify(island, null, 2) + '\n');
});
