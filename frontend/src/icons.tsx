import React from 'react';

const paths = {
  overview: <><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="15" y="3" width="6" height="8" rx="1.5"/><rect x="3" y="15" width="8" height="6" rx="1.5"/><rect x="15" y="15" width="6" height="6" rx="1.5"/></>,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/></>,
  chart: <><path d="M3 20h18M5 16l5-6 4 3 6-9"/><circle cx="10" cy="10" r="1"/><circle cx="14" cy="13" r="1"/></>,
  risk: <><path d="M10.4 4.5 2.8 18a1.8 1.8 0 0 0 1.6 2.7h15.2a1.8 1.8 0 0 0 1.6-2.7L13.6 4.5a1.8 1.8 0 0 0-3.2 0Z"/><path d="M12 9v4.5m0 3.5h.01"/></>,
  clipboard: <><rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-5"/></>,
  settings: <><path d="m9 3 .6 2.2a7 7 0 0 1 4.8 0L15 3l3 1.7-.6 2.2a7 7 0 0 1 2.4 4.1l2.2.8v3.4l-2.2.7a7 7 0 0 1-2.4 4.1l.6 2.2-3 1.7-.6-2.2a7 7 0 0 1-4.8 0L9 22l-3-1.7.6-2.2a7 7 0 0 1-2.4-4.1L2 13.3v-3.4l2.2-.8a7 7 0 0 1 2.4-4.1L6 2.8z" transform="translate(2 0) scale(.83)"/><circle cx="12" cy="12" r="3"/></>,
  leaf: <><path d="M20 3C9 3 3 8 4 15c1 6 8 7 12 2 4-5 4-10 4-14Z"/><path d="M3 21c3-7 8-10 14-14"/></>,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  chevron: <path d="m9 18 6-6-6-6"/>, down: <path d="m6 9 6 6 6-6"/>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  pulse: <path d="M2 12h5l3-8 4 16 3-8h5"/>,
  layers: <><path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/></>,
  user: <><circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.5-8 8-8s8 3 8 8"/></>,
  menu: <path d="M3 6h18M3 12h18M3 18h18"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  refresh: <><path d="M20 8a8 8 0 1 0 1 7M20 3v5h-5"/></>
};

export type IconName = keyof typeof paths;
export function Icon({ name, size = 20, className = '' }: { name: IconName; size?: number; className?: string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export function OliveMark() {
  return <svg viewBox="0 0 72 55" className="olive-mark" aria-hidden="true" fill="none">
    <path d="M10 49C26 38 39 24 59 6M28 36 22 18M39 26l-1-17M44 22l17-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <g fill="currentColor" stroke="#c8cd89" strokeWidth=".8">
      <path d="M22 25C12 20 13 11 10 8c10 2 16 8 12 17Z"/><path d="M30 34C20 34 16 29 9 27c9-4 18-3 21 7Z"/>
      <path d="M37 17C30 12 32 5 31 2c8 4 12 10 6 15Z"/><path d="M42 23C47 12 56 9 68 9c-6 8-13 14-26 14Z"/>
      <path d="M49 15C49 7 56 3 64 2c-3 7-8 12-15 13Z"/>
    </g>
    <ellipse cx="29" cy="43" rx="5" ry="7" transform="rotate(32 29 43)" fill="#a9b660"/>
    <ellipse cx="42" cy="35" rx="5" ry="7" transform="rotate(-24 42 35)" fill="#c0c976"/>
  </svg>;
}
