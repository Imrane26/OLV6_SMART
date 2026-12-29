import { useMemo, useState } from 'react';
import type { Tree } from '../api';
import { fieldPoint, formatDay, formatSpad, parcelLabel, OLEA_SOURCE, type FieldPoint } from '../fieldData';
import { latestObservation } from '../liveData';
import { Icon } from '../icons';
import { SatelliteMap, satelliteConfigured } from './SatelliteMap';
import { validGeographic } from '../satelliteMap';

function color(value: number | undefined, min: number, max: number) {
  if (value === undefined || !Number.isFinite(value)) return '#8c9686';
  const t = max === min ? .5 : Math.max(0, Math.min(1, (value-min)/(max-min)));
  const low = [191, 135, 59], high = [49, 105, 66];
  return `rgb(${low.map((v,i) => Math.round(v + (high[i]-v)*t)).join(',')})`;
}

function TreeSheet({ point, min, max }: { point?: FieldPoint; min: number; max: number }) {
  return <aside className="panel tree-sheet">
    <h2>Fiche de l’arbre</h2>
    {!point ? <p className="empty">Sélectionne un arbre sur la carte.</p> : <>
      <div className="tree-sheet-name"><span className="tree-dot" style={{ background: color(point.spad, min, max) }}/><strong>{point.id}</strong></div>
      <div className="tree-sheet-reading"><span>Mesure SPAD</span><strong>{point.spad === undefined ? '—' : formatSpad(point.spad)}</strong></div>
      <dl className="tree-sheet-facts">
        <div><dt>Parcelle</dt><dd>{parcelLabel(point.parcelId)}</dd></div>
        <div><dt>Date</dt><dd>{formatDay(point.date)}</dd></div>
        {point.crs === 'EPSG:4326' ? <>
          <div><dt>Latitude</dt><dd>{point.y.toFixed(6)}°</dd></div>
          <div><dt>Longitude</dt><dd>{point.x.toFixed(6)}°</dd></div>
        </> : <><div><dt>Coordonnée X</dt><dd>{point.x}</dd></div><div><dt>Coordonnée Y</dt><dd>{point.y}</dd></div></>}
        {typeof point.ndvi === 'number' && <div><dt>NDVI</dt><dd>{formatSpad(point.ndvi)}</dd></div>}
      </dl>
      {point.source === OLEA_SOURCE && <a className="tree-sheet-source" href={OLEA_SOURCE} target="_blank" rel="noreferrer">Source OLEA-PRED · CC BY 4.0</a>}
      <p className="tree-sheet-note">Le SPAD renseigne la chlorophylle des feuilles. Une mesure seule ne confirme pas un dépérissement.</p>
    </>}
  </aside>;
}

export function GroveExplorer({ trees, year, selected, select }: {
  trees: Tree[]; year: string; selected: string; select: (id: string) => void;
}) {
  const [satellite, setSatellite] = useState(true);
  const points = useMemo(() => trees.flatMap(t => {
    const o = latestObservation(t, year);
    return o ? [fieldPoint(t.tree_id, o)] : [];
  }).sort((a,b) => a.id.localeCompare(b.id)), [trees, year]);
  const parcels = [...new Set(points.map(p => p.parcelId))].sort();
  const parcel = points.find(p => p.id === selected)?.parcelId || parcels[0];
  const visible = points.filter(p => p.parcelId === parcel);
  const active = visible.find(p => p.id === selected) || visible[0];
  const values = visible.flatMap(p => typeof p.spad === 'number' ? [p.spad] : []);
  const min = values.length ? Math.min(...values) : 0, max = values.length ? Math.max(...values) : 0;
  const geographic = visible.length > 0 && visible.every(validGeographic);
  const factor = geographic ? Math.cos(visible.reduce((a,p) => a+p.y, 0)/visible.length * Math.PI/180) : 1;
  const xs = visible.map(p => p.x * factor), ys = visible.map(p => p.y);
  const left = Math.min(...xs), right = Math.max(...xs), bottom = Math.min(...ys), top = Math.max(...ys);
  const scale = Math.min(610 / (right-left || 1), 280 / (top-bottom || 1));
  const px = (p: FieldPoint) => 350 + (p.x*factor - (left+right)/2)*scale;
  const py = (p: FieldPoint) => 180 - (p.y - (bottom+top)/2)*scale;
  return <div className="grove-explorer">
    <section className="panel grove-map-panel">
      <div className="panel-heading"><div><h2>Parcelle et mesures</h2></div>
        {!!parcels.length && <label className="chart-select"><select aria-label="Parcelle affichée" value={parcel} onChange={e => {
          const first = points.find(p => p.parcelId === e.target.value); if (first) select(first.id);
        }}>{parcels.map(p => <option key={p} value={p}>{parcelLabel(p)}</option>)}</select><Icon name="down" size={14}/></label>}
      </div>
      {visible.length ? <>
        {geographic && satelliteConfigured && <div className="map-mode" aria-label="Fond de carte">
          <button type="button" aria-pressed={satellite} onClick={() => setSatellite(true)}>Satellite</button>
          <button type="button" aria-pressed={!satellite} onClick={() => setSatellite(false)}>Repère</button>
        </div>}
        {satellite && geographic && satelliteConfigured ? <SatelliteMap key={`${parcel}-${year}`}
          points={visible} selected={active?.id} select={select} pointColor={p => color(p.spad,min,max)}
          fallback={<div className="grove-map-frame"><svg className="grove-map" viewBox="0 0 700 360"
            aria-label="Positions des arbres. Sélectionne un point pour voir sa fiche.">
            <rect width="700" height="360" fill="#e9eddf"/>
            {visible.map(p => <g key={p.id} role="button" tabIndex={0} aria-label={p.id}
              onClick={() => select(p.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(p.id); } }}>
              <circle cx={px(p)} cy={py(p)} r={active?.id === p.id ? 12 : 9} fill={color(p.spad,min,max)} stroke="#fffdf6" strokeWidth="2"/>
            </g>)}
          </svg></div>}/> : <div className="grove-map-frame"><svg className="grove-map" viewBox="0 0 700 360" aria-label="Positions des arbres. Sélectionne un point pour voir sa fiche.">
          <defs><pattern id="grove-grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M 28 0 L 0 0 0 28" fill="none" stroke="#d2dac7" strokeWidth="1"/></pattern></defs>
          <rect width="700" height="360" fill="#e9eddf"/><rect width="700" height="360" fill="url(#grove-grid)"/>
          {visible.map(p => <g key={p.id} role="button" tabIndex={0} aria-label={`${p.id}, SPAD ${p.spad ?? 'indisponible'}`}
            aria-pressed={active?.id === p.id} onClick={() => select(p.id)} onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(p.id); }
            }}>
            {active?.id === p.id && <circle cx={px(p)} cy={py(p)} r="14" fill="none" stroke="#334d32" strokeWidth="2"/>}
            <circle cx={px(p)} cy={py(p)} r="9" fill={color(p.spad,min,max)} stroke="#fffdf6" strokeWidth="2"/>
            <title>{p.id} · {p.spad === undefined ? 'SPAD indisponible' : `SPAD ${formatSpad(p.spad)}`}</title>
          </g>)}
        </svg></div>}
        <div className="grove-legend"><strong>SPAD</strong>{values.length > 0 && <>
          <span>{formatSpad(min)}</span><i className="grove-scale"/><span>{formatSpad(max)}</span></>}
          <span className="legend-missing"><i/>Sans mesure</span></div>
        <p className="grove-map-note">{satellite && geographic && satelliteConfigured ? 'Sélectionne un point pour ouvrir sa fiche.' : 'Positions relatives des arbres · Sélectionne un point pour ouvrir sa fiche.'}</p>
        {geographic && !satelliteConfigured && <p className="grove-map-note">Fond satellite à configurer.</p>}
      </> : <p className="empty">Aucune position disponible pour cette campagne.</p>}
    </section>
    <TreeSheet point={active} min={min} max={max}/>
  </div>;
}
