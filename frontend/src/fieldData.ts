import type { Observation, Tree } from './api';
import reference from './oleaFbsReference.json';
import settat from './oleaSettatReference.json';
import { inYear, latestObservation } from './liveData';

export const OLEA_SOURCE = 'https://doi.org/10.5281/zenodo.10920137';
export type FieldPoint = Observation & { id: string; spad?: number };
const references = [...reference, ...settat];
export function parcelLabel(id: string) {
  if (id === 'OLEA-FBS') return 'Fkih Ben Salah';
  if (id === 'OLEA-SETTAT') return 'Settat';
  return id;
}

export function fieldPoint(id: string, observation: Observation): FieldPoint {
  const ref = references.find(r => r.tree_id === id && r.date === observation.date &&
    r.parcelId === observation.parcelId && Math.abs(r.x - observation.x) < 1e-8 &&
    Math.abs(r.y - observation.y) < 1e-8);
  return { ...observation, id, spad: observation.spad ?? ref?.spad,
    source: observation.source ?? ref?.source, crs: observation.crs ?? ref?.crs };
}

export function latestFieldPoints(trees: Tree[], year: string): FieldPoint[] {
  return trees.flatMap(t => {
    const observation = latestObservation(t, year);
    return observation ? [fieldPoint(t.tree_id, observation)] : [];
  });
}

export function fieldHistory(trees: Tree[], year: string): FieldPoint[] {
  return trees.flatMap(t => t.observations.filter(o => inYear(o.date, year)).map(o => fieldPoint(t.tree_id, o)))
    .filter(o => typeof o.spad === 'number' && Number.isFinite(o.spad));
}

export const formatSpad = (v: number) => v.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
export function formatDay(day: string) {
  const parts = day.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : day;
}
