import { useState, type FormEvent } from 'react';
import { api, errorMessage, type Inspection, type Tree } from '../api';
import { formatDay } from '../fieldData';

const missionLabels: Record<string, string> = { planned: 'Planifiée', in_progress: 'En cours', completed: 'Terminée' };
const labels: Record<string, string> = { sain: 'Sain', stresse: 'Stressé', mort: 'Mort' };

export function InspectionWorkspace({ trees, missions }: { trees: Tree[]; missions: Inspection[] }) {
  const [active, setActive] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const mission = missions.find(m => m.inspection_id === active);
  const visible = missions.filter(m => filter === 'all' || m.status === filter);
  const parcels = [...new Set(trees.flatMap(t => t.observations.map(o => o.parcelId)))].sort();
  const [parcel, setParcel] = useState('all');
  const available = trees.filter(t => (parcel === 'all' || t.observations.some(o => o.parcelId === parcel))
      && t.tree_id.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a,b) => a.tree_id.localeCompare(b.tree_id));
  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!chosen.length) { setMessage('Sélectionne au moins un arbre.'); return; }
    setBusy(true); setMessage('');
    try {
      const result = await api<Inspection>('inspections/api/inspections', { tree_ids: chosen });
      setActive(result.inspection_id); setChosen([]); setFilter('all'); setMessage('Mission créée.');
    } catch (err) { setMessage(errorMessage(err)); } finally { setBusy(false); }
  }
  async function confirm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    setBusy(true); setMessage('');
    try {
      await api('inspections/api/inspections/' + encodeURIComponent(active) + '/confirm', {
        tree_id: f.get('tree'), label: f.get('label'), date: f.get('date'),
        notes: f.get('notes'), photos: String(f.get('photo')).trim() ? [String(f.get('photo')).trim()] : []
      });
      form.reset(); setMessage('Décision enregistrée.');
    } catch (err) { setMessage(errorMessage(err)); } finally { setBusy(false); }
  }
  return <>
    <div className="compact-stats">{(['planned','in_progress','completed'] as const).map(s =>
      <article className="panel" key={s}><span>{missionLabels[s]}</span><strong>{missions.filter(m => m.status === s).length}</strong></article>)}</div>
    {message && <p role="status" className="notice">{message}</p>}
    <section className="panel operation-panel">
      <div className="panel-heading"><div><h2>Missions d’inspection</h2></div>
        <label className="chart-select"><select aria-label="Statut de la mission" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">Tous les statuts</option>{Object.entries(missionLabels).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
        </select></label>
      </div>
      {!visible.length ? <p className="empty">Aucune mission pour ce filtre.</p> : <div className="mission-list">
        {visible.map(m => <button className={active === m.inspection_id ? 'mission-item active' : 'mission-item'} key={m.inspection_id}
          onClick={() => { setActive(m.inspection_id); setMessage(''); }}>
          <strong>Mission {m.inspection_id.slice(0,8)}</strong><span>{missionLabels[m.status] || m.status} · {m.tree_ids.length} arbre(s)</span>
        </button>)}
      </div>}
      {mission && <div className="mission-detail"><h3>Mission {mission.inspection_id.slice(0,8)}</h3>
        <p>{new Set(mission.confirmations.map(c => c.tree_id)).size} / {mission.tree_ids.length} arbres avec décision</p>
        <form className="operation-form" onSubmit={confirm}>
          <label>Arbre<select name="tree" required>{mission.tree_ids.map(id => <option key={id}>{id}</option>)}</select></label>
          <label>État constaté<select name="label"><option value="sain">Sain</option><option value="stresse">Stressé</option><option value="mort">Mort</option></select></label>
          <label>Date<input name="date" type="date" required/></label>
          <label>Référence photo<input name="photo"/></label><label>Notes<input name="notes"/></label>
          <button className="text-button" disabled={busy}>Enregistrer la décision</button>
        </form>
        <h3>Historique des décisions</h3>
        {mission.confirmations.length ? <ul>{mission.confirmations.map(c => <li key={c.decision_id}>
          {formatDay(c.date)} · {c.tree_id} · {labels[c.label] || c.label}{c.notes && ` · ${c.notes}`}
        </li>)}</ul> : <p>Aucune décision enregistrée.</p>}
      </div>}
    </section>
    <section className="panel operation-panel"><h2>Créer une mission</h2>
      <form onSubmit={create}>
        <div className="selection-tools"><label className="context-select">Parcelle<select value={parcel} onChange={e => { setParcel(e.target.value); setChosen([]); }}>
          <option value="all">Toutes</option>{parcels.map(p => <option key={p}>{p}</option>)}
        </select></label>
        <label className="context-select">Rechercher un arbre<input value={search} onChange={e => setSearch(e.target.value)} placeholder="Identifiant"/></label></div>
        <p>{chosen.length} arbre(s) sélectionné(s)</p>
        <div className="selection-tools">
          <button type="button" className="text-button" disabled={!available.length} onClick={() => setChosen(old => [...new Set([...old, ...available.map(t => t.tree_id)])])}>Sélectionner les résultats</button>
          <button type="button" className="text-button" disabled={!chosen.length} onClick={() => setChosen([])}>Tout désélectionner</button>
        </div>
        <div className="tree-check-list">{available.map(t => <label className="checkbox-label" key={t.tree_id}>
          <input type="checkbox" checked={chosen.includes(t.tree_id)} onChange={e => setChosen(old => e.target.checked
            ? [...old,t.tree_id] : old.filter(id => id !== t.tree_id))}/>{t.tree_id}
        </label>)}</div>
        {!available.length && <p>Aucun arbre ne correspond à cette sélection.</p>}
        <button className="text-button" disabled={busy || !chosen.length}>Créer une mission</button>
      </form>
    </section>
  </>;
}
