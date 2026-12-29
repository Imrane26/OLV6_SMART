import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../api';

interface Comparison {
  baseline: { alert_indices: number[] };
  cusum: { alert_indices: number[] };
  isolation_forest: { available: boolean; alert_indices?: number[]; reason?: string };
  recovery?: { status: string; drop_threshold: number; recovery_tolerance: number };
  note: string;
}

const recoveryLabels: Record<string, string> = {
  recuperation_non_evaluable: 'Récupération non évaluable avec deux observations',
  aucune_baisse_significative: 'Aucune baisse atteignant le seuil choisi',
  baisse_avec_recuperation: 'Baisse suivie d’une récupération possible',
  baisse_sans_recuperation_observee: 'Baisse sans récupération observée'
};

export function ComparisonPanel({ tree = '', parcel = '' }: { tree?: string; parcel?: string }) {
  const [result, setResult] = useState<Comparison | null>(null);
  const [message, setMessage] = useState('');
  const [series, setSeries] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const values = series.trim().split(/[\s;]+/).map(Number);
    if (values.length < 2 || values.length > 500 || values.some(v => !Number.isFinite(v) || v < -1 || v > 1)) {
      setMessage('Saisis de 2 à 500 valeurs NDVI entre -1 et 1, séparées par des espaces.'); return;
    }
    const from = String(f.get('from')), to = String(f.get('to'));
    if (from >= to) { setMessage('La date finale doit suivre la date initiale.'); return; }
    setBusy(true); setMessage(''); setResult(null);
    try {
      const response = await api<{ result: { trees: { details: { comparison: Comparison } }[] } }>('changes/api/tree-changes/jobs', {
        parcelId: f.get('parcel'), dateFrom: from, dateTo: to,
        trees: [{ tree_id: f.get('tree'), series: values, indicators: { vigor_loss: Math.max(0, (values[0] - values[values.length - 1]) / 2) } }]
      });
      setResult(response.result.trees[0].details.comparison);
    } catch (err) { setMessage(errorMessage(err)); } finally { setBusy(false); }
  }
  const indices = (items: number[]) => items.length ? items.map(i => i + 1).join(', ') : 'Aucune';
  return <section className="panel operation-panel">
    <h2>Comparer les méthodes</h2>
    <p>Repérez les baisses de NDVI dans une série de mesures datées.</p>
    <form className="operation-form" onSubmit={submit}>
      <label>Parcelle<input name="parcel" defaultValue={parcel} required /></label>
      <label>Arbre<input name="tree" defaultValue={tree} required /></label>
      <label>Première date<input name="from" type="date" required /></label>
      <label>Dernière date<input name="to" type="date" required /></label>
      <label>NDVI ordonnés, séparés par des espaces<input value={series} onChange={e => setSeries(e.target.value)} required placeholder="0.76 0.75 0.74 0.73 0.71 0.69 0.65 0.54" /></label>
      <button type="button" className="text-button" onClick={() => setSeries('0.76 0.75 0.74 0.73 0.71 0.69 0.65 0.54')}>Exemple simulé</button>
      <button type="button" className="text-button" onClick={() => { setSeries('0.76 0.52 0.74'); setResult(null); }}>Exemple simulé avec récupération</button>
      <button className="text-button" disabled={busy}>{busy ? 'Comparaison en cours…' : 'Comparer les méthodes'}</button>
    </form>
    {message && <p role="alert">{message}</p>}
    {result && <div><h3>Observations signalées</h3><ul>
      <li>Seuil NDVI · {indices(result.baseline.alert_indices)}</li>
      <li>CUSUM · {indices(result.cusum.alert_indices)}</li>
      <li>Isolation Forest · {result.isolation_forest.available ? indices(result.isolation_forest.alert_indices || []) : result.isolation_forest.reason}</li>
    </ul>{result.recovery && <><h3>Évolution de la vigueur</h3>
      <p>{recoveryLabels[result.recovery.status] || result.recovery.status}</p>
      <p>Seuil de baisse {result.recovery.drop_threshold} NDVI · tolérance de récupération {result.recovery.recovery_tolerance} NDVI. Interprétation indicative.</p></>}
      <p>{result.note}</p></div>}
  </section>;
}
