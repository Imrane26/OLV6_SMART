import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../api';

export function TreeTracking() {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form), id = String(f.get('id')).trim();
    setBusy(true); setMessage('');
    try {
      await api('tracking/api/trees/' + encodeURIComponent(id) + '/observations', {
        parcelId: String(f.get('parcel')).trim(), date: f.get('date'), x: Number(f.get('x')), y: Number(f.get('y')),
        ...(f.get('ndvi') ? { ndvi: Number(f.get('ndvi')) } : {}),
        ...(f.get('spad') ? { spad: Number(f.get('spad')) } : {}),
        ...(f.get('geographic') === 'on' ? { crs: 'EPSG:4326' } : {})
      });
      form.reset(); setMessage(`Observation enregistrée pour ${id}.`);
    } catch (err) { setMessage(errorMessage(err)); } finally { setBusy(false); }
  }
  async function associate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const points = String(f.get('points')).split(';').map(pair => pair.trim().split(/\s+/).map(Number));
    if (points.some(p => p.length !== 2 || p.some(v => !Number.isFinite(v)))) {
      setMessage('Saisis des paires X Y séparées par des points-virgules.'); return;
    }
    setBusy(true); setMessage('');
    try {
      const result = await api<{ correspondences: { ambiguous_previous_ids: string[]; distance: number | null }[] }>(
        'tracking/api/tree-correspondences', {
          parcelId: f.get('parcel'), date: f.get('date'), maxDistance: Number(f.get('distance')),
          observations: points.map(([x,y]) => ({ x, y }))
        });
      const matched = result.correspondences.filter(c => c.distance !== null).length;
      const ambiguous = result.correspondences.filter(c => c.ambiguous_previous_ids.length).length;
      form.reset();
      setMessage(`${matched} correspondance(s), ${result.correspondences.length - matched} nouvel(aux) arbre(s), ${ambiguous} ambiguïté(s) à vérifier.`);
    } catch (err) { setMessage(errorMessage(err)); } finally { setBusy(false); }
  }
  return <section className="panel operation-panel">
    <h2>Enregistrer des observations</h2>
    <p>Ajoute une mesure datée ou associe de nouvelles positions aux arbres déjà suivis.</p>
    <details><summary>Ajouter une observation</summary>
      <form className="operation-form" onSubmit={submit}>
        <label>Identifiant arbre<input name="id" required/></label>
        <label>Parcelle<input name="parcel" required/></label>
        <label>Date<input name="date" type="date" required/></label>
        <label>Coordonnée X<input name="x" type="number" step="any" required/></label>
        <label>Coordonnée Y<input name="y" type="number" step="any" required/></label>
        <label>SPAD facultatif<input name="spad" type="number" min="0" step="any"/></label>
        <label>NDVI facultatif<input name="ndvi" type="number" min="-1" max="1" step="any"/></label>
        <label className="checkbox-label"><input name="geographic" type="checkbox"/> X longitude, Y latitude (WGS84)</label>
        <button className="text-button" disabled={busy}>Enregistrer</button>
      </form>
    </details>
    <details><summary>Associer des positions à une nouvelle date</summary>
      <form className="operation-form" onSubmit={associate}>
        <label>Parcelle<input name="parcel" required/></label>
        <label>Date<input name="date" type="date" required/></label>
        <label>Positions X Y<input name="points" placeholder="10 20; 30 40" required/></label>
        <label>Distance maximale<input name="distance" type="number" min="0.000001" step="any" defaultValue="3" required/></label>
        <button className="text-button" disabled={busy}>Associer et enregistrer</button>
      </form>
    </details>
    {message && <p role="status">{message}</p>}
  </section>;
}
