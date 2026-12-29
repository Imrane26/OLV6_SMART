import { useState } from 'react';
import { Icon } from '../icons';
import { parcels, format, type Campaign, type Parcel } from '../data';

export function Trend({ year, selected, onSelect, compact = false }: { year: Campaign; selected: Parcel | null; onSelect?: (parcel: Parcel | null) => void; compact?: boolean }) {
  const [hover, setHover] = useState<string | null>(null);
  const series = selected ? [selected] : parcels;
  const palette = ['#476b36', '#d1852d', '#a1a448', '#718f67', '#7d8171', '#b27d52'];
  const x = (i: number) => 70 + i * 330, y = (v: number) => 156 - (v - .45) / .35 * 130;
  const avg = (i: number) => parcels.reduce((a,p) => a+p.values[i],0)/parcels.length;
  const lines = selected ? series.map(p => ({ label: p.id, values: p.values, color: '#476b36' })) : [
    { label: 'Moyenne', values: [0,1,2].map(avg), color: palette[0] },
    ...parcels.slice(0, 3).map((p,i) => ({ label: p.id, values: p.values, color: palette[i+1] }))
  ];
  return <section className="panel trend-panel"><div className="panel-heading"><div><span className="eyebrow">SÉRIES TEMPORELLES</span><h2>Évolution du NDVI</h2></div>
    {!compact && <label className="chart-select"><span className="sr-only">Parcelle du graphique</span><select value={selected?.id || ''} onChange={e => onSelect?.(parcels.find(p => p.id === e.target.value) || null)}><option value="">Vue générale</option>{parcels.map(p => <option key={p.id} value={p.id}>{p.id}</option>)}</select><Icon name="down" size={14}/></label>}
  </div>
  <div className="chart-wrap"><svg viewBox="0 0 770 195" role="img" aria-label="Évolution illustrative de l’indice NDVI de 2019 à 2021">
    {[.45,.55,.65,.75].map(v => <g key={v}><line x1="70" x2="730" y1={y(v)} y2={y(v)} stroke="#e2e1d5" strokeDasharray="3 4"/><text x="52" y={y(v)+4} textAnchor="end" className="axis">{format(v)}</text></g>)}
    {['2019','2020','2021'].map((v,i) => <g key={v}><text x={x(i)} y="184" textAnchor="middle" className="axis">{v}</text>{year === v && <line x1={x(i)} x2={x(i)} y1="17" y2="158" stroke="#a5aa89" strokeDasharray="4 5"/>}</g>)}
    {lines.map(line => <g key={line.label}><polyline points={line.values.map((v,i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={line.color} strokeWidth="2.7" strokeLinejoin="round"/>{line.values.map((v,i) => <circle key={i} cx={x(i)} cy={y(v)} r={hover === `${line.label}-${i}` ? 6 : 4} fill={line.color} stroke="#fffdf6" strokeWidth="1.5" onMouseEnter={() => setHover(`${line.label}-${i}`)} onMouseLeave={() => setHover(null)}><title>{line.label} · {2019+i} : {format(v)}</title></circle>)}</g>)}
  </svg></div><div className="chart-legend">{lines.map(l => <span key={l.label}><i style={{background:l.color}}/>{l.label}</span>)}</div>
  </section>;
}
