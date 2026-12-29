import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import type { FieldPoint } from '../fieldData';
import { formatSpad } from '../fieldData';
import { fitView, MAP_HEIGHT, MAP_WIDTH, project, screenPoint, TILE_SIZE, visibleTiles, WORLD_IMAGERY, type MapView } from '../satelliteMap';

const apiKey = (import.meta.env.VITE_ARCGIS_API_KEY as string | undefined)?.trim();
export const satelliteConfigured = Boolean(apiKey);

type Tile = { x: number; y: number; left: number; top: number };

// Une tuile peut manquer à un niveau de détail donné. Afficher alors la
// portion correspondante de sa tuile parente, sans retirer le reste de la carte.
function ImageryTile({ tile, zoom }: { tile: Tile; zoom: number }) {
  const [sourceZoom, setSourceZoom] = useState(zoom);
  const [unavailable, setUnavailable] = useState(false);
  const factor = 2 ** (zoom - sourceZoom);
  const x = Math.floor(tile.x / factor), y = Math.floor(tile.y / factor);
  const size = TILE_SIZE / factor;
  const offsetX = (tile.x - x * factor) * size, offsetY = (tile.y - y * factor) * size;
  if (unavailable) return <rect x={tile.left} y={tile.top} width={TILE_SIZE} height={TILE_SIZE} fill="#dce2d2"/>;
  return <svg x={tile.left} y={tile.top} width={TILE_SIZE} height={TILE_SIZE}
    viewBox={`${offsetX} ${offsetY} ${size} ${size}`} overflow="hidden" pointerEvents="none">
    <image key={sourceZoom} href={`${WORLD_IMAGERY}/tile/${sourceZoom}/${y}/${x}?token=${encodeURIComponent(apiKey || '')}`}
      width={TILE_SIZE} height={TILE_SIZE} onError={() => {
        if (sourceZoom <= Math.max(0, zoom - 4)) setUnavailable(true);
        else setSourceZoom(sourceZoom - 1);
      }}/>
  </svg>;
}

export function SatelliteMap({ points, selected, select, pointColor, fallback }: {
  points: FieldPoint[]; selected?: string; select: (id: string) => void;
  pointColor: (point: FieldPoint) => string; fallback: ReactNode;
}) {
  const projected = points.map(p => ({ ...p, position: project(p.x, p.y) }));
  const initial = () => fitView(projected.map(p => p.position));
  const [view, setView] = useState<MapView>(initial);
  const [credits, setCredits] = useState('');
  const [failed, setFailed] = useState(false);
  const drag = useRef<{ x: number; y: number; view: MapView } | null>(null);

  useEffect(() => {
    if (!apiKey) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => { setFailed(true); controller.abort(); }, 10000);
    fetch(`${WORLD_IMAGERY}?f=json&token=${encodeURIComponent(apiKey)}`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(data => {
        if (data.error || !data.copyrightText) throw Error();
        setCredits(String(data.copyrightText));
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => window.clearTimeout(timeout));
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, []);

  function startDrag(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, view };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function moveDrag(e: PointerEvent<SVGSVGElement>) {
    if (!drag.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const start = drag.current;
    const size = TILE_SIZE * 2 ** start.view.zoom;
    setView({ ...start.view,
      x: Math.max(0, Math.min(1, start.view.x - (e.clientX - start.x) * MAP_WIDTH / rect.width / size)),
      y: Math.max(0, Math.min(1, start.view.y - (e.clientY - start.y) * MAP_HEIGHT / rect.height / size)) });
  }
  function zoom(delta: number) {
    setView(v => ({ ...v, zoom: Math.max(2, Math.min(19, v.zoom + delta)) }));
  }
  if (!apiKey || failed) return <>{fallback}<p className="grove-map-note">Fond satellite indisponible. Le repère des arbres reste accessible.</p></>;
  return <div className="satellite-map">
    <div className="satellite-viewport">
      <svg className="grove-map satellite-canvas" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        aria-label="Carte satellite et positions des arbres" onPointerDown={startDrag} onPointerMove={moveDrag}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="#dce2d2"/>
        {credits && visibleTiles(view).map(tile => <ImageryTile key={`${view.zoom}/${tile.x}/${tile.y}`}
          tile={tile} zoom={view.zoom}/>)}
        {projected.map(p => {
          const at = screenPoint(p.position, view);
          if (at.x < -16 || at.y < -16 || at.x > MAP_WIDTH + 16 || at.y > MAP_HEIGHT + 16) return null;
          return <g key={p.id} role="button" tabIndex={0} aria-label={`${p.id}, SPAD ${p.spad ?? 'indisponible'}`}
            aria-pressed={selected === p.id} onPointerDown={e => e.stopPropagation()} onClick={() => select(p.id)}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(p.id); } }}>
            {selected === p.id && <circle cx={at.x} cy={at.y} r="15" fill="none" stroke="#fff" strokeWidth="3"/>}
            <circle cx={at.x} cy={at.y} r="9" fill={pointColor(p)} stroke="#fff" strokeWidth="2.5"/>
            <title>{p.id} · {p.spad === undefined ? 'SPAD indisponible' : `SPAD ${formatSpad(p.spad)}`}</title>
          </g>;
        })}
      </svg>
      <div className="satellite-controls" aria-label="Commandes de la carte">
        <button type="button" onClick={() => zoom(1)} disabled={view.zoom >= 19} aria-label="Agrandir">+</button>
        <button type="button" onClick={() => zoom(-1)} disabled={view.zoom <= 2} aria-label="Réduire">−</button>
        <button type="button" onClick={() => setView(initial())}>Recentrer</button>
      </div>
      {!credits && <span className="satellite-loading" role="status">Chargement du fond satellite…</span>}
    </div>
    <div className="satellite-credit">Imagerie <a href="https://www.arcgis.com/home/item.html?id=2a060171c43e44888911e0d89145fd0c" target="_blank" rel="noreferrer">Esri World Imagery</a>{credits && ` · ${credits}`}</div>
  </div>;
}
