import { Icon, type IconName } from '../icons';
import { parcels, ndvi, state, format, type Campaign } from '../data';

export function Stats({ year }: { year: Campaign }) {
  const counts = parcels.reduce((a, p) => { a[state(p, year)]++; return a; }, { priority: 0, watch: 0, stable: 0 });
  const average = parcels.reduce((a, p) => a + ndvi(p, year), 0) / parcels.length;
  const stats: [string, number | string, IconName, string, string][] = [
    ['Parcelles suivies', parcels.length, 'map', 'neutral', 'Sur la campagne'],
    ['À surveiller', counts.watch, 'pulse', 'watch', 'Variation à suivre'],
    ['À inspecter', counts.priority, 'search', 'priority', 'Priorité terrain'],
    ['NDVI moyen', format(average), 'leaf', 'neutral', 'Indice de végétation']
  ];
  return <div className="stats">{stats.map(([label, value, icon, tone, note]) => <article className={`stat ${tone}`} key={label}>
    <div className="stat-icon"><Icon name={icon} size={23}/></div><div><span className="stat-label">{label}</span><strong>{value}</strong><small>{note}</small></div>
  </article>)}</div>;
}
