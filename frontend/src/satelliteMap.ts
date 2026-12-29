export type GeographicPoint = { x: number; y: number };
export type MapView = { x: number; y: number; zoom: number };
export const MAP_WIDTH = 700;
export const MAP_HEIGHT = 360;
export const TILE_SIZE = 256;
const MAX_LAT = 85.05112878;

export function project(longitude: number, latitude: number): GeographicPoint {
  const lat = Math.max(-MAX_LAT, Math.min(MAX_LAT, latitude)) * Math.PI / 180;
  return { x: (longitude + 180) / 360, y: (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 };
}

export function validGeographic(p: { x: number; y: number; crs?: string }) {
  return p.crs === 'EPSG:4326' && Number.isFinite(p.x) && Number.isFinite(p.y)
    && p.x >= -180 && p.x <= 180 && p.y >= -MAX_LAT && p.y <= MAX_LAT;
}

export function fitView(points: GeographicPoint[]): MapView {
  if (!points.length) return { x: .5, y: .5, zoom: 2 };
  const xs = points.map(p => p.x), ys = points.map(p => p.y);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
  const scale = Math.min((MAP_WIDTH - 100) / Math.max(right - left, 1e-9),
    (MAP_HEIGHT - 90) / Math.max(bottom - top, 1e-9));
  return { x: (left + right) / 2, y: (top + bottom) / 2,
    zoom: Math.max(2, Math.min(19, Math.floor(Math.log2(scale / TILE_SIZE)))) };
}

export function screenPoint(p: GeographicPoint, view: MapView): GeographicPoint {
  const size = TILE_SIZE * 2 ** view.zoom;
  return { x: MAP_WIDTH / 2 + (p.x - view.x) * size, y: MAP_HEIGHT / 2 + (p.y - view.y) * size };
}

export function visibleTiles(view: MapView) {
  const count = 2 ** view.zoom, size = TILE_SIZE * count;
  const left = view.x * size - MAP_WIDTH / 2, top = view.y * size - MAP_HEIGHT / 2;
  const tiles: { x: number; y: number; left: number; top: number }[] = [];
  for (let y = Math.floor(top / TILE_SIZE); y <= Math.floor((top + MAP_HEIGHT) / TILE_SIZE); y++) {
    if (y < 0 || y >= count) continue;
    for (let x = Math.floor(left / TILE_SIZE); x <= Math.floor((left + MAP_WIDTH) / TILE_SIZE); x++) {
      if (x < 0 || x >= count) continue;
      tiles.push({ x, y, left: x * TILE_SIZE - left, top: y * TILE_SIZE - top });
    }
  }
  return tiles;
}

export const WORLD_IMAGERY = 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer';
