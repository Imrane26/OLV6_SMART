import { useEffect, useState, type FormEvent } from 'react';
import { api, errorMessage, type RiskScore } from '../api';

export function RiskHistory() {
  const [scores, setScores] = useState<RiskScore[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function load() {
    try { setScores((await api<{ scores: RiskScore[] }>('risk/api/risk-scores')).scores); setError(''); }
    catch (e) { setError(errorMessage(e)); }
  }
  useEffect(() => {
    void load();
  }, []);
  async function evaluate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    try {
      await api('risk/api/risk-scores', { tree_id: f.get('tree'), date: f.get('date'),
        indicators: { vigor_loss: Number(f.get('loss')) }, seasonal: f.get('seasonal') === 'on' });
      await load();
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  }
  return <section className="panel operation-panel"><h2>Historique des risques par arbre</h2>
    {error && <p role="alert">{error}</p>}
    {!error && !scores.length && <p>Aucun score enregistré.</p>}
    <details><summary>Calculer un score</summary><form className="operation-form" onSubmit={evaluate}>
      <label>Arbre<input name="tree" required /></label>
      <label>Date<input name="date" type="date" required /></label>
      <label>Perte de vigueur (0 à 1)<input name="loss" type="number" min="0" max="1" step="any" required /></label>
      <label>Variation saisonnière<input name="seasonal" type="checkbox" /></label>
      <button className="text-button" disabled={busy}>Calculer</button>
    </form></details>
    <ul>{[...scores].sort((a,b) => a.date.localeCompare(b.date)).map(s =>
      <li key={s.tree_id + s.date}>{s.date} · {s.tree_id} · {s.score.toFixed(2)} · {s.status}</li>)}</ul>
  </section>;
}
