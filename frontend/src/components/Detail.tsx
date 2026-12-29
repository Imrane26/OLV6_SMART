import { useEffect } from 'react';
import { Icon } from '../icons';
import { format, ndvi, type Campaign, type Parcel } from '../data';
import { Badge } from './Badge';
import { Trend } from './Trend';

export function Detail({ parcel, year, close }: { parcel: Parcel; year: Campaign; close: () => void }) {
  useEffect(() => { const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler); }, [close]);
  return <div className="modal-backdrop" onMouseDown={close}><section className="detail-modal" role="dialog" aria-modal="true" aria-label={`Détail ${parcel.id}`} onMouseDown={e => e.stopPropagation()}>
    <button className="modal-close icon-button" onClick={close} autoFocus aria-label="Fermer"><Icon name="close"/></button>
    <span className="eyebrow">FICHE PARCELLE</span><h2>{parcel.id}</h2><Badge parcel={parcel} year={year}/>
    <div className="detail-photo" style={{ backgroundPosition: parcel.crop }}/><div className="detail-facts"><div><small>Surface</small><strong>{parcel.area.toLocaleString('fr-FR')} ha</strong></div><div><small>NDVI {year}</small><strong>{format(ndvi(parcel, year))}</strong></div></div>
    <Trend year={year} selected={parcel} compact/>
  </section></div>;
}
