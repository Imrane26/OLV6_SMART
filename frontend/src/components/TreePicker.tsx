import type { Tree } from '../api';
import { latestFieldPoints, formatDay, formatSpad } from '../fieldData';

export function TreePicker({ trees, year, selected, select }: {
  trees: Tree[]; year: string; selected: string; select: (id: string) => void;
}) {
  const points = latestFieldPoints(trees, year).sort((a,b) => a.id.localeCompare(b.id));
  const point = points.find(p => p.id === selected);
  return <section className="panel context-panel">
    <div><h2>Choisir un arbre</h2></div>
    <label className="context-select">Arbre suivi
      <select value={point?.id || ''} onChange={e => select(e.target.value)}>
        <option value="">Sélectionner un arbre</option>
        {points.map(p => <option key={p.id} value={p.id}>{p.id} · {p.parcelId}</option>)}
      </select>
    </label>
    {point ? <p className="context-detail">{point.parcelId} · Dernière observation {formatDay(point.date)}
      {point.spad !== undefined && ` · SPAD ${formatSpad(point.spad)}`}</p>
      : <p className="panel-intro">{points.length ? 'La sélection préremplit les formulaires disponibles.' : 'Aucun arbre observé pour cette campagne.'}</p>}
  </section>;
}
