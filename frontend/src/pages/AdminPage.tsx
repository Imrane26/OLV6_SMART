import { PageHeader } from '../components/PageHeader';
import { LiveNotice } from '../components/LiveDashboard';
import type { LiveData } from '../liveData';
import type { ServiceStatus } from '../types';
import { UserAdmin } from '../components/UserAdmin';
import { SettatImport } from '../components/SettatImport';

export function AdminPage({ data, service, role, openAccounts }: { data: LiveData; service: ServiceStatus; role: string; openAccounts: () => void }) {
  const services = [
    ['Suivi des arbres', 'Suivi :'], ['Historique des analyses', 'Analyses :'],
    ['Évaluation des risques', 'Risques :'], ['Inspections', 'Inspections :']
  ];
  return <><PageHeader demo={false} title="Administration" subtitle="Gérez les accès de l’équipe et consultez l’état des services."/>
    <LiveNotice data={data}/>
    <section className="panel operation-panel"><h2>Services de l’observatoire</h2>
      <p>État des derniers accès depuis cette application.</p>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>Service</th><th>Accès</th></tr></thead><tbody>
        <tr><td>Analyse temporelle</td><td><span className={`status-pill ${service === 'online' ? 'stable' : 'watch'}`}>{service === 'online' ? 'Disponible' : service === 'degraded' ? 'Service partiel' : service === 'checking' ? 'Vérification' : 'Indisponible'}</span></td></tr>
        {services.map(([name, prefix]) => {
          const failure = data.errors.find(e => e.startsWith(prefix));
          return <tr key={name}><td>{name}</td><td><span className={`status-pill ${failure || data.loading ? 'watch' : 'stable'}`}>
            {data.loading ? 'Vérification' : failure ? 'Accès en erreur' : 'Lecture disponible'}</span></td></tr>;
        })}
      </tbody></table></div>
    </section>
    {role === 'ADMIN' && <><UserAdmin openCreate={openAccounts}/><SettatImport/></>}
  </>;
}
