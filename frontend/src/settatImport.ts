import { api, type Tree } from './api';
import records from './oleaSettatReference.json';

type Result = { added: number; present: number };
let inFlight: Promise<Result> | undefined;

async function run(progress?: (count: number, total: number) => void): Promise<Result> {
  const { trees } = await api<{ trees: Tree[] }>('tracking/api/trees');
  const existing = new Map(trees.map(t => [t.tree_id, t]));
  const pending = [];
  for (const record of records) {
    const tree = existing.get(record.tree_id);
    if (tree && tree.observations.some(o => o.parcelId !== record.parcelId))
      throw new Error('Parcelle différente pour ' + record.tree_id + '. Import arrêté.');
    const observation = tree?.observations.find(o => o.date === record.date);
    if (observation) {
      if (Math.abs(observation.x - record.x) > 1e-8 ||
          Math.abs(observation.y - record.y) > 1e-8 || observation.spad !== record.spad)
        throw new Error('Mesure existante différente pour ' + record.tree_id + ' le ' + record.date + '. Import arrêté.');
    } else pending.push(record);
  }
  let added = 0;
  try {
    for (const { tree_id, ...observation } of pending) {
      await api('tracking/api/trees/' + encodeURIComponent(tree_id) + '/observations', observation, false);
      added++;
      progress?.(added, pending.length);
    }
  } finally {
    if (added) window.dispatchEvent(new Event('olv6-data-changed'));
  }
  return { added, present: records.length - added };
}

export function importSettat(progress?: (count: number, total: number) => void) {
  if (!inFlight) inFlight = run(progress).finally(() => { inFlight = undefined; });
  return inFlight;
}
