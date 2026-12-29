import type { Page } from '../types';
import type { LiveData } from '../liveData';
import { latestScore } from '../liveData';
import { parcelLabel, formatDay } from '../fieldData';
import { PageHeader } from '../components/PageHeader';
import { LiveDashboard, LiveNotice, LiveTrend } from '../components/LiveDashboard';
import { GroveExplorer } from '../components/GroveExplorer';
import { FieldObservations } from '../components/FieldObservations';
import { TreePicker } from '../components/TreePicker';
import { SpadTrend } from '../components/SpadTrend';
import { RecentAnalyses } from '../components/RecentAnalyses';
import { riskLabel, riskTone } from '../riskData';

type Props = { page: Page; data: LiveData; year: string; selected: string; select: (id: string) => void };
export function FarmerPage({ page, ...props }: Props) {
  const { data, year } = props;
  if (page === 'overview') return <><PageHeader demo={false} title="Mon oliveraie" subtitle="Vue des parcelles qui vous sont affectées."/><LiveDashboard {...props}/></>;
  if (page === 'parcels') return <><PageHeader demo={false} title="Mes parcelles" subtitle="Positions et mesures des arbres suivis."/>
    <LiveNotice data={data}/><GroveExplorer {...props} trees={data.trees}/><FieldObservations trees={data.trees} year={year}/></>;
  if (page === 'analysis') return <><PageHeader demo={false} title="Mes analyses" subtitle="Historique des comparaisons enregistrées."/>
    <LiveNotice data={data}/><TreePicker trees={data.trees} year={year} selected={props.selected} select={props.select}/>
    <SpadTrend trees={data.trees} year={year} selected={props.selected}/>
    {data.trees.some(t => t.observations.some(o => typeof o.ndvi === 'number')) && <LiveTrend {...props} trees={data.trees}/>}
    <RecentAnalyses jobs={data.analyses} year={year}/></>;
  if (page === 'risks') return <><PageHeader demo={false} title="Mes risques" subtitle="Dernier état enregistré pour chaque arbre."/>
    <LiveNotice data={data}/><section className="panel operation-panel"><h2>Suivi des risques</h2>
      {!data.scores.length ? <p className="empty">Aucun score enregistré pour vos parcelles.</p> :
        <div className="table-scroll"><table className="data-table"><thead><tr><th>Arbre</th><th>Date</th><th>Score</th><th>État</th></tr></thead>
          <tbody>{data.trees.map(t => latestScore(data.scores,t.tree_id,year)).filter(s => s !== undefined).map(s =>
            <tr key={s.tree_id}><td>{s.tree_id}</td><td>{formatDay(s.date)}</td><td>{s.score.toLocaleString('fr-FR')}</td>
              <td><span className={'status-pill ' + riskTone(s.status)}>{riskLabel(s.status)}</span></td></tr>)}</tbody></table></div>}
    </section></>;
  if (page === 'inspections') return <><PageHeader demo={false} title="Mes inspections" subtitle="Résultats des missions concernant vos arbres."/>
    <LiveNotice data={data}/><section className="panel operation-panel"><h2>Missions</h2>
      {!data.missions.length && <p className="empty">Aucune mission disponible pour vos parcelles.</p>}
      {data.missions.map(m => <article key={m.inspection_id}><h3>{m.inspection_id}</h3>
        <p>Arbres : {m.tree_ids.join(', ')} · {m.status === 'completed' ? 'Terminée' : m.status === 'in_progress' ? 'En cours' : 'Planifiée'}</p>
        <ul>{m.confirmations.map(c => <li key={c.decision_id}>{c.tree_id} · {formatDay(c.date)} · {c.label}{c.notes ? ' · ' + c.notes : ''}</li>)}</ul>
      </article>)}
    </section></>;
  return <p className="empty">Cette page n’est pas accessible à ce compte.</p>;
}
