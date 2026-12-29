import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { LiveOverviewPage, LiveParcelsPage, LiveAnalysisPage, LiveRisksPage } from './pages/LivePages';
import { InspectionsPage } from './pages/InspectionsPage';
import { AdminPage } from './pages/AdminPage';
import { AccountCreatePage } from './pages/AccountCreatePage';
import { useLiveData, yearsFor } from './liveData';
import { latestObservation } from './liveData';
import type { Page, ServiceStatus } from './types';
import { readSession, clearSession, roleLabel, type Session } from './auth';
import { FarmerPage } from './pages/FarmerPage';
import { LoginScreen } from './components/LoginScreen';
import { SettatSync } from './components/SettatImport';

export function App() {
  const [session, setSession] = useState<Session | null>(readSession);
  useEffect(() => {
    const changed = () => setSession(readSession());
    window.addEventListener('olv6-session-changed', changed);
    return () => window.removeEventListener('olv6-session-changed', changed);
  }, []);
  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(clearSession, Math.max(0, session.expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [session]);
  return session ? <Workspace session={session}/> : <LoginScreen/>;
}

function Workspace({ session }: { session: Session }) {
  const [page, setPage] = useState<Page>('overview');
  const [year, setYear] = useState('all');
  const [selected, setSelected] = useState('');
  const [menu, setMenu] = useState(false);
  const [service, setService] = useState<ServiceStatus>('checking');
  const farmer = session.role === 'AGRICULTEUR';
  const data = useLiveData(session.role);
  const years = yearsFor(data.trees, data.scores);

  useEffect(() => {
    let active = true;
    let pending: AbortController | undefined;
    const check = async () => {
      pending?.abort();
      const controller = new AbortController();
      pending = controller;
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch('/gateway/changes/ready', { signal: controller.signal, cache: 'no-store' });
        const result = await response.json().catch(() => null);
        if (active && pending === controller) setService(response.ok && result?.status === 'ready' ? 'online'
          : result?.status === 'not_ready' ? 'degraded' : 'offline');
      } catch {
        if (active && pending === controller) setService('offline');
      } finally { window.clearTimeout(timeout); }
    };
    void check();
    const interval = window.setInterval(() => void check(), 30000);
    const onVisible = () => { if (document.visibilityState === 'visible') void check(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { active = false; pending?.abort(); window.clearInterval(interval); document.removeEventListener('visibilitychange', onVisible); };
  }, []);

  function navigate(id: Page) {
    if ((id === 'admin' || id === 'accounts') && session.role !== 'ADMIN') return;
    setPage(id); setMenu(false); setSelected('');
    void data.refresh();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function openAnalysis() {
    const first = [...data.trees].sort((a,b) => a.tree_id.localeCompare(b.tree_id))
      .find(t => latestObservation(t, year));
    setSelected(selected || first?.tree_id || '');
    setPage('analysis'); setMenu(false);
    void data.refresh();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const props = { data, year, selected, select: setSelected };
  return <div className="app-shell">
    <Sidebar page={page} navigate={navigate} open={menu} close={() => setMenu(false)} role={session.role}/>
    <div className="workspace">
      <Topbar page={page} year={year} years={years} setYear={y => { setYear(y); setSelected(''); }} service={service} openMenu={() => setMenu(true)}/>
      <div className="session-bar"><span>{session.username} · {roleLabel(session.role)}</span>
        <button className="text-button" onClick={clearSession}>Se déconnecter</button></div>
      {session.role === 'ADMIN' && <SettatSync/>}
      <main className="main-content">
        {farmer && <FarmerPage page={page} {...props}/>}
        {!farmer && <>
        {page === 'overview' && <LiveOverviewPage {...props}/>}
        {page === 'parcels' && <LiveParcelsPage {...props} openAnalysis={openAnalysis}/>}
        {page === 'analysis' && <LiveAnalysisPage {...props}/>}
        {page === 'risks' && <LiveRisksPage {...props}/>}
        {page === 'inspections' && <InspectionsPage data={data}/>}
        {page === 'admin' && <AdminPage data={data} service={service} role={session.role} openAccounts={() => navigate('accounts')}/>}
        {page === 'accounts' && session.role === 'ADMIN' && <AccountCreatePage/>}
        </>}
        <footer className="footer"><span>OLV6 · Observatoire des oliveraies</span><span>Données des services locaux</span></footer>
      </main>
    </div>
  </div>;
}
