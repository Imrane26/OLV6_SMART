import { useState } from 'react';
import { Icon } from '../icons';
import { parcels, state, statusLabels, type Campaign, type Parcel, type ParcelState } from '../data';
import { colors } from '../palette';
import type { SelectParcel } from '../types';

export function ParcelMap({ year, selected, select }: { year: Campaign; selected: Parcel | null; select: SelectParcel }) {
  const [zoom, setZoom] = useState(1);
  const width = 1536 / zoom, height = 700 / zoom;
  const box = `${(1536-width)/2} ${150+(700-height)/2} ${width} ${height}`;
  return <section className="panel map-panel">
    <div className="panel-heading"><div><span className="eyebrow">CARTOGRAPHIE</span><h2>Carte des parcelles</h2></div><span className="map-tag"><Icon name="layers" size={15}/> Vue aérienne</span></div>
    <div className="map-frame">
      <svg className="parcel-map" viewBox={box} preserveAspectRatio="xMidYMid slice" aria-label="Carte illustrative des parcelles">
        <image href="/grove-map.png" x="0" y="0" width="1536" height="1024"/>
        {parcels.map(p => {
          const tone = state(p, year), active = selected?.id === p.id;
          return <g key={p.id} className="map-parcel" role="button" tabIndex={0} aria-label={`Sélectionner ${p.id}`} onClick={() => select(p)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(p); } }}>
            <polygon points={p.shape} fill={colors[tone]} fillOpacity={active ? .58 : .26} stroke={active ? '#fff8db' : colors[tone]} strokeWidth={active ? 7 : 4} vectorEffect="non-scaling-stroke"/>
            <g transform={`translate(${p.label[0]} ${p.label[1]})`}><rect x="-41" y="-18" width="82" height="36" rx="6" fill="#243727" fillOpacity=".94"/><text textAnchor="middle" dominantBaseline="central" fill="#fff8e5" fontSize="22" fontWeight="600">{p.id}</text></g>
          </g>;
        })}
      </svg>
      <div className="zoom-controls"><button onClick={() => setZoom(z => Math.min(2, +(z+.25).toFixed(2)))} disabled={zoom >= 2} aria-label="Agrandir la carte">+</button><button onClick={() => setZoom(z => Math.max(1, +(z-.25).toFixed(2)))} disabled={zoom <= 1} aria-label="Réduire la carte">−</button></div>
      <span className="north" title="Orientation illustrative">N <b>▲</b></span>
      <span className="map-credit">Fond illustratif</span>
    </div>
    <div className="map-legend">{(Object.keys(statusLabels) as ParcelState[]).map(key => <span key={key}><i style={{ background: colors[key] }}/>{statusLabels[key]}</span>)}</div>
  </section>;
}
