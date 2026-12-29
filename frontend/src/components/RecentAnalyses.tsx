import type { AnalysisJob } from '../api';
import { inYear } from '../liveData';

const recoveryLabels: Record<string, string> = {
  recuperation_non_evaluable: 'Récupération non évaluable',
  aucune_baisse_significative: 'Aucune baisse au seuil choisi',
  baisse_avec_recuperation: 'Baisse avec récupération possible',
  baisse_sans_recuperation_observee: 'Baisse sans récupération observée'
};

export function RecentAnalyses({ jobs, year }: { jobs: AnalysisJob[]; year: string }) {
  const visible = jobs.filter(j => inYear(j.dateTo, year)).slice(0, 5);
  return <section className="panel operation-panel">
    <h2>Analyses récentes</h2>
    <p>Les cinq dernières comparaisons de la campagne sélectionnée.</p>
    {!visible.length && <p className="empty">Aucune analyse enregistrée pour cette campagne.</p>}
    {visible.map(job => <article key={job.job_id}>
      <h3>{job.parcelId} · {job.dateFrom} → {job.dateTo}</h3>
      <ul>{job.result.trees.map((tree, i) => <li key={tree.tree_id + i}>
        <strong>{tree.tree_id}</strong> · {tree.details.comparison?.recovery
          ? recoveryLabels[tree.details.comparison.recovery.status] || 'Série analysée'
          : typeof tree.indicators.image_distance === 'number'
            ? `Distance image ${tree.indicators.image_distance.toFixed(3)} / 1` : 'Analyse enregistrée'}
        {tree.details.model_provenance === 'synthetic_demo' && ' · Modèle de démonstration'}
      </li>)}</ul>
    </article>)}
  </section>;
}
