import { useState, type FormEvent } from 'react';
import { api, errorMessage, type Tree, type RiskScore } from '../api';
import { formatDay } from '../fieldData';
import { currentScores, riskLabel, riskTone } from '../riskData';
import { latestObservation } from '../liveData';

export function RiskWorkspace({ trees, scores, year, selected, select }: {
  trees: Tree[]; scores: RiskScore[]; year: string; selected: string; select: (id: string) => void;
}) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState('all');
  const available = trees.filter(t => latestObservation(t, year)).sort((a,b) => a.tree_id.localeCompare(b.tree_id));
  const latest = currentScores(scores, year);
  const rows = latest.filter(s => filter === 'all' || s.status === filter)
    .sort((a,b) => a.status === 'candidate_a_inspecter' && b.status !== a.status ? -1
      : b.status === 'candidate_a_inspecter' && a.status !== b.status ? 1 : b.score - a.score);
  async function evaluate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setMessage('');
    try {
      const result = await api<RiskScore>('risk/api/risk-scores', {
        tree_id: String(f.get('tree')).trim(), date: f.get('date'),
        indicators: { vigor_loss: Number(f.get('loss')) }, seasonal: f.get('seasonal') === 'on'
      });
      select(result.tree_id);
      setMessage(`Score enregistré pour ${result.tree_id} · ${riskLabel(result.status)}.`);
    } catch (err) { setMessage(errorMessage(err)); } finally { setBusy(false); }
  }
  return <>
    <div className="compact-stats">
      <article className="panel"><span>Arbres avec score</span><strong>{latest.length}</strong></article>
      <article className="panel"><span>À inspecter</span><strong>{latest.filter(s => s.status === 'candidate_a_inspecter').length}</strong></article>
      <article className="panel"><span>En surveillance</span><strong>{latest.filter(s => s.status === 'surveillance').length}</strong></article>
    </div>
    <section className="panel operation-panel">
      <div className="panel-heading"><div><h2>Derniers scores par arbre</h2></div>
        <label className="chart-select"><select aria-label="Filtrer les risques" value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="all">Tous les statuts</option><option value="candidate_a_inspecter">À inspecter</option>
          <option value="surveillance">Surveillance</option><option value="variation_saisonniere">Variation saisonnière</option>
        </select></label>
      </div>
      {!rows.length && <p>Les arbres évalués apparaîtront ici.</p>}
      {!rows.length ? <p className="empty">Aucun score pour cette sélection.</p> : <div className="table-scroll"><table className="data-table">
        <thead><tr><th>Arbre</th><th>Date</th><th>Score</th><th>Statut</th></tr></thead>
        <tbody>{rows.map(s => <tr key={s.tree_id}><td><button className="text-button" onClick={() => select(s.tree_id)}>{s.tree_id}</button></td>
          <td>{formatDay(s.date)}</td><td>{s.score.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} / 1</td>
          <td><span className={`status-pill ${riskTone(s.status)}`}>{riskLabel(s.status)}</span></td></tr>)}</tbody>
      </table></div>}
    </section>
    <section className="panel operation-panel">
      <h2>Évaluer un risque</h2>
      <p>Indiquez la perte de vigueur estimée, de 0 (aucune perte) à 1 (perte maximale), et si elle est saisonnière.</p>
      <form className="operation-form" onSubmit={evaluate}>
        <label>Arbre<select name="tree" value={available.some(t => t.tree_id === selected) ? selected : ''} onChange={e => select(e.target.value)} required>
          <option value="">Choisir un arbre</option>{available.map(t => <option key={t.tree_id}>{t.tree_id}</option>)}
        </select></label>
        <label>Date<input name="date" type="date" required/></label>
        <label>Perte de vigueur (0–1)<input name="loss" type="number" min="0" max="1" step="any" required/></label>
        <label className="checkbox-label"><input name="seasonal" type="checkbox"/> Variation saisonnière</label>
        <button className="text-button" disabled={busy || !available.length}>Calculer et enregistrer</button>
      </form>
      {message && <p role="status">{message}</p>}
    </section>
  </>;
}
