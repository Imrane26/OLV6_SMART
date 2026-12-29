import { useState } from 'react';
import { Icon } from '../icons';
import { parcels, ndvi, state, statusLabels, format, type Campaign } from '../data';
import type { Page, SelectParcel } from '../types';
import { Badge } from './Badge';

export function ParcelTable({ year, page, select }: { year: Campaign; page: Page; select: SelectParcel }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const rows = parcels.filter(p => p.id.toLowerCase().includes(query.toLowerCase()) && (filter === 'all' || state(p, year) === filter) && (page !== 'risks' || state(p, year) !== 'stable'));
  return <section className="panel table-panel"><div className="table-tools"><label className="search-field"><Icon name="search" size={18}/><input placeholder="Rechercher une parcelle" value={query} onChange={e => setQuery(e.target.value)}/></label><select aria-label="Filtrer par état" value={filter} onChange={e => setFilter(e.target.value)}><option value="all">Tous les états</option>{Object.entries(statusLabels).map(([k,v]) => <option value={k} key={k}>{v}</option>)}</select></div>
    <div className="table-scroll"><table><thead><tr><th>Parcelle</th><th>Surface</th><th>NDVI {year}</th><th>État indicatif</th><th/></tr></thead><tbody>{rows.map(p => <tr key={p.id}><td><strong>{p.id}</strong></td><td>{p.area.toLocaleString('fr-FR')} ha</td><td>{format(ndvi(p, year))}</td><td><Badge parcel={p} year={year}/></td><td><button className="text-button" onClick={() => select(p, true)}>Détails <Icon name="chevron" size={15}/></button></td></tr>)}</tbody></table></div>{!rows.length && <p className="empty">Aucun résultat pour ces filtres.</p>}
  </section>;
}
