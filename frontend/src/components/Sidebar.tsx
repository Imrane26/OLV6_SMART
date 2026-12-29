import React from 'react';
import { Icon, OliveMark } from '../icons';
import { sections } from '../navigation';
import type { Page } from '../types';

export function Sidebar({ page, navigate, open, close, role }: { page: Page; navigate: (page: Page) => void; open: boolean; close: () => void; role: string }) {
  return <>
    {open && <button className="scrim" aria-label="Fermer le menu" onClick={close}/>}
    <aside className={`sidebar ${open ? 'is-open' : ''}`}>
      <div className="brand"><OliveMark/><span>OLV6</span></div>
      <p className="brand-caption">Observatoire du dépérissement<br/>des oliveraies</p>
      <div className="side-divider"/>
      <div className="nav-caption">ESPACE DE SUIVI</div>
      <nav aria-label="Navigation principale">
        {sections.filter(([id]) => !['admin','accounts'].includes(id) || role === 'ADMIN').map(([id, label, icon], i) => <React.Fragment key={id}>
          {i === 5 && <div className="nav-separator"/>}
          <button className={`nav-item ${page === id ? 'active' : ''}`} aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)}>
            <Icon name={icon}/><span>{label}</span>{page === id && <span className="active-dot"/>}
          </button>
        </React.Fragment>)}
      </nav>
      <div className="side-bottom"><div className="side-avatar"><Icon name="leaf" size={19}/></div><div><strong>Espace OLV6</strong><small>Suivi des services</small></div></div>
    </aside>
  </>;
}
