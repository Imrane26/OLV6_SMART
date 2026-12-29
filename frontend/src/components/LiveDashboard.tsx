import { useMemo } from 'react';
import { Icon, type IconName } from '../icons';
import type { LiveData } from '../liveData';
import { decimal, inYear, latestObservation, latestScore } from '../liveData';
import type { Tree, RiskScore } from '../api';
import { RecentAnalyses } from './RecentAnalyses';
import { FieldObservations } from './FieldObservations';
import { GroveExplorer } from './GroveExplorer';
import { SpadTrend } from './SpadTrend';
import { formatDay, formatSpad, latestFieldPoints } from '../fieldData';

type Props = { data: LiveData; year: string; selected: string; select: (id: string) => void };

export function LiveNotice({ data }: { data: LiveData }) {
  return <>{data.loading && <p role="status">Chargement des services…</p>}
    {data.errors.map(e => <p className="notice" role="alert" key={e}>{e}</p>)}
    <button className="text-button refresh-button" disabled={data.loading} onClick={() => void data.refresh()}>{data.errors.length ? 'Réessayer' : 'Actualiser les données'}</button>
  </>;
}

function tone(score?: RiskScore) {
  return score?.status === 'candidate_a_inspecter' ? '#bd6938' :
    score?.status === 'surveillance' ? '#a3943d' : '#648052';
}

export function LiveMap({ data, year, selected, select }: Props) {
  const points = data.trees.flatMap(t => {
    const o = latestObservation(t, year);
    return o ? [{ id: t.tree_id, ...o }] : [];
  });
  const parcels = [...new Set(points.map(p => p.parcelId))].sort();
  const parcel = points.find(p => p.id === selected)?.parcelId || parcels[0];
  const visible = points.filter(p => p.parcelId === parcel);
  const xs = visible.map(p => p.x), ys = visible.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const scale = Math.min(620 / (maxX - minX || 1), 250 / (maxY - minY || 1));
  const x = (v: number) => 350 + (v - (minX + maxX) / 2) * scale;
  const y = (v: number) => 155 - (v - (minY + maxY) / 2) * scale;
  return <section className="panel map-panel">
    <div className="panel-heading"><div><span className="eyebrow">CARTOGRAPHIE</span><h2>Positions des arbres</h2></div>
      {parcels.length > 0 && <label className="chart-select"><select aria-label="Parcelle de la carte" value={parcel} onChange={e => select(points.find(p => p.parcelId === e.target.value)?.id || '')}>
        {parcels.map(p => <option key={p}>{p}</option>)}</select><Icon name="down" size={14}/></label>}
    </div>
    {visible.length ? <svg className="live-map" viewBox="0 0 700 310" role="img" aria-label="Positions des arbres dans le repère de la parcelle">
      <defs><pattern id="grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M 25 0 L 0 0 0 25" fill="none" stroke="#d9dfcf" strokeWidth="1"/></pattern></defs>
      <rect width="700" height="310" fill="#eef0e5"/><rect width="700" height="310" fill="url(#grid)"/>
      {visible.map(p => <g key={p.id} role="button" tabIndex={0} aria-label={'Sélectionner ' + p.id}
        onClick={() => select(p.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(p.id); } }}>
        <circle cx={x(p.x)} cy={y(p.y)} r={selected === p.id ? 10 : 7} fill={tone(latestScore(data.scores, p.id, year))} stroke="#fffdf6" strokeWidth="2"/>
        {selected === p.id && <text x={x(p.x)} y={y(p.y)-15} textAnchor="middle" fontSize="13" fill="#344331">{p.id}</text>}
        <title>{p.id} · {p.x}, {p.y}</title>
      </g>)}
    </svg> : <p className="empty">Aucune position disponible pour cette campagne.</p>}
    <p className="panel-intro">Repère des observations de la parcelle sélectionnée.</p>
    {visible.length > 0 && <div className="operation-list">{visible.map(p => <button className="text-button" key={p.id} onClick={() => select(p.id)}>{p.id}</button>)}</div>}
  </section>;
}

export function LiveTrend({ trees, selected, select, year = 'all' }: { trees: Tree[]; selected: string; select: (id: string) => void; year?: string }) {
  const series = useMemo(() => {
    const entries = trees.filter(t => !selected || t.tree_id === selected)
      .flatMap(t => t.observations.filter(o => typeof o.ndvi === 'number' && inYear(o.date, year)).map(o => ({ date: o.date, value: o.ndvi! })));
    const grouped = new Map<string, number[]>();
    entries.forEach(o => grouped.set(o.date, [...(grouped.get(o.date) || []), o.value]));
    return [...grouped].sort(([a],[b]) => a.localeCompare(b)).map(([date, v]) => ({ date, value: v.reduce((a,b) => a+b, 0)/v.length }));
  }, [trees, selected, year]);
  const start = series.length ? Date.parse(series[0].date) : 0;
  const end = series.length ? Date.parse(series[series.length - 1].date) : 0;
  const x = (i: number) => end === start ? 385 : 65 + (Date.parse(series[i].date) - start) * 640 / (end - start);
  const y = (v: number) => 145 - (v + 1) * 62;
  return <section className="panel trend-panel"><div className="panel-heading">
    <div><span className="eyebrow">SÉRIES TEMPORELLES</span><h2>Évolution du NDVI</h2></div>
    <label className="chart-select"><select aria-label="Arbre du graphique" value={selected} onChange={e => select(e.target.value)}>
      <option value="">Moyenne des arbres</option>{trees.map(t => <option key={t.tree_id} value={t.tree_id}>{t.tree_id}</option>)}</select><Icon name="down" size={14}/></label>
    </div>
    {series.length === 1 ? <p className="panel-intro">Une seule date disponible · {series[0].date} · NDVI {decimal(series[0].value)}.</p>
      : series.length ? <div className="chart-wrap"><svg viewBox="0 0 770 185" role="img" aria-label="Évolution du NDVI enregistré">
      {[-1, 0, 1].map(v => <g key={v}><line x1="65" x2="705" y1={y(v)} y2={y(v)} stroke="#d9dfcf" strokeDasharray="4 4"/><text className="axis" x="45" y={y(v)+4} textAnchor="end">{v}</text></g>)}
      <polyline points={series.map((p,i) => `${x(i)},${y(p.value)}`).join(' ')} stroke="#476b36" strokeWidth="3" fill="none"/>
      {series.map((p,i) => <g key={p.date}><circle cx={x(i)} cy={y(p.value)} r="4" fill="#476b36"><title>{p.date} · {decimal(p.value)}</title></circle>
        {(i === 0 || i === series.length-1 || (series.length <= 7)) && <text className="axis" x={x(i)} y="172" textAnchor="middle">{p.date}</text>}</g>)}
    </svg></div> : <p className="empty">Aucune mesure NDVI enregistrée. Ajoute une observation avec un NDVI dans Parcelles.</p>}
  </section>;
}

export function LiveDashboard(props: Props) {
  const { data, year, selected, select } = props;
  const points = latestFieldPoints(data.trees, year);
  const parcels = new Set(points.map(p => p.parcelId));
  const values = points.flatMap(p => typeof p.spad === 'number' ? [p.spad] : []);
  const lastDate = points.filter(p => typeof p.spad === 'number').map(p => p.date).sort().at(-1);
  const candidates = data.trees.filter(t => latestScore(data.scores, t.tree_id, year)?.status === 'candidate_a_inspecter');
  const stats: [string, string | number, IconName, string][] = [
    ['Arbres suivis', points.length, 'leaf', 'Avec observations'],
    ['Parcelles', parcels.size, 'map', 'Avec observations'],
    ['SPAD moyen', values.length ? formatSpad(values.reduce((a,b) => a+b, 0)/values.length) : '—', 'pulse', 'Dernière mesure par arbre'],
    ['Dernière mesure SPAD', lastDate ? formatDay(lastDate) : '—', 'search', 'Date la plus récente']
  ];
  return <>
    <LiveNotice data={data}/>
    <div className="stats">{stats.map(([label,value,icon,note]) => <article className="stat neutral" key={label}>
      <div className="stat-icon"><Icon name={icon} size={23}/></div><div><span className="stat-label">{label}</span><strong>{value}</strong><small>{note}</small></div>
    </article>)}</div>
    <GroveExplorer trees={data.trees} year={year} selected={selected} select={select}/>
    <section className="panel priorities dashboard-priorities"><div className="panel-heading"><div><span className="eyebrow">SUIVI TERRAIN</span><h2>Priorités</h2></div><span className="count">{candidates.length}</span></div>
        {candidates.length ? <div className="priority-list">{candidates.map(t => <button className="priority-card" key={t.tree_id} onClick={() => select(t.tree_id)}>
          <strong>{t.tree_id}</strong><span className="badge priority">À inspecter</span></button>)}</div> : <p className="empty">{data.scores.some(s => inYear(s.date, year)) ? 'Aucun candidat enregistré pour cette campagne.' : 'Aucun score de risque enregistré pour cette campagne. Consultez la page Risques pour en calculer un.'}</p>}
      </section>
    <SpadTrend trees={data.trees} year={year} selected={selected}/>
    {points.some(p => typeof p.ndvi === 'number') && <LiveTrend trees={data.trees} selected={selected} select={select} year={year}/>}
    <RecentAnalyses jobs={data.analyses} year={year}/>
    <FieldObservations trees={data.trees} year={year}/>
  </>;
}
