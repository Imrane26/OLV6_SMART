import { Icon } from '../icons';
import { sections } from '../navigation';
import type { Page, ServiceStatus } from '../types';

export function Topbar({ page, year, years, setYear, service, openMenu }: { page: Page; year: string; years: string[]; setYear: (year: string) => void; service: ServiceStatus; openMenu: () => void }) {
  const label = sections.find(([id]) => id === page)?.[1];
  return <header className="topbar">
    <button className="mobile-menu icon-button" onClick={openMenu} aria-label="Ouvrir le menu"><Icon name="menu"/></button>
    <div className="breadcrumb"><Icon name="leaf" size={18}/><span>Espace de suivi</span><Icon name="chevron" size={14}/><strong>{label}</strong></div>
    <div className="top-actions">
      <span className={`connection ${service}`} title="Disponibilité du service d’analyse"><i/>{service === 'online' ? 'Analyse disponible' : service === 'degraded' ? 'Analyse partielle' : service === 'checking' ? 'Connexion…' : 'Analyse inaccessible'}</span>
      {page !== 'admin' && page !== 'accounts' && page !== 'inspections' && <label className="campaign"><Icon name="calendar" size={17}/><span>Campagne</span><select value={year} onChange={e => setYear(e.target.value)} aria-label="Campagne">
        <option value="all">Toutes</option>{years.map(y => <option key={y}>{y}</option>)}</select><Icon name="down" size={14}/></label>}
    </div>
  </header>;
}
