import type { Tree } from '../api';
import { fieldHistory, OLEA_SOURCE } from '../fieldData';

export function FieldObservations({ trees, year }: { trees: Tree[]; year: string }) {
  const rows = fieldHistory(trees, year).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  return <section className="panel operation-panel">
    <h2>Mesures de terrain</h2>
    {!rows.length ? <p className="empty">Aucune mesure SPAD disponible pour cette campagne.</p> : <>
      <p>{rows.length} mesure(s) SPAD associée(s) aux arbres suivis.</p>
      <details><summary>Afficher les mesures</summary><ul>{rows.map(r => <li key={r.id + r.date}>
        <strong>{r.id}</strong> · {r.parcelId} · {r.date} · SPAD {r.spad!.toLocaleString('fr-FR')}
      </li>)}</ul></details>
      {rows.some(r => r.source === OLEA_SOURCE) && <p>Source des données FBS ·
        {' '}Bouslihim et al., <a href="https://doi.org/10.5281/zenodo.10920137" target="_blank" rel="noreferrer">OLEA-PRED</a> (CC BY 4.0). Identifiants adaptés pour OLV6.</p>}
    </>}
  </section>;
}
