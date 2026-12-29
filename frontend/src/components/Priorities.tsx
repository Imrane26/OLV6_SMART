import { Icon } from '../icons';
import { parcels, ndvi, state, format, type Campaign } from '../data';
import type { SelectParcel } from '../types';
import { Badge } from './Badge';

export function Priorities({ year, select }: { year: Campaign; select: SelectParcel }) {
  const list = parcels.filter(p => state(p, year) !== 'stable').sort((a,b) => ndvi(a, year) - ndvi(b, year));
  return <section className="panel priorities"><div className="panel-heading"><div><span className="eyebrow">SUIVI TERRAIN</span><h2>Priorités</h2></div><span className="count">{list.length}</span></div>
    <p className="panel-intro">Parcelles dont la vigueur mérite une attention particulière.</p>
    <div className="priority-list">{list.length ? list.map(p => <button className="priority-card" key={p.id} onClick={() => select(p, true)}>
      <span className="thumbnail" style={{ backgroundPosition: p.crop }}/><span className="priority-info"><strong>{p.id}</strong><Badge parcel={p} year={year}/><small>{p.area.toLocaleString('fr-FR')} ha · NDVI {format(ndvi(p, year))}</small></span><Icon name="chevron" size={16}/>
    </button>) : <p className="empty">Aucune priorité pour cette campagne.</p>}</div>
  </section>;
}
