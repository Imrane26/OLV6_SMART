import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorMessage, type Tree, type RiskScore, type Inspection, type AnalysisJob } from './api';

export function useLiveData(role = '') {
  const [trees, setTrees] = useState<Tree[]>([]);
  const [scores, setScores] = useState<RiskScore[]>([]);
  const [missions, setMissions] = useState<Inspection[]>([]);
  const [analyses, setAnalyses] = useState<AnalysisJob[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const request = useRef(0);
  const refresh = useCallback(async () => {
    const current = ++request.current;
    setLoading(true);
    if (role === 'AGRICULTEUR') {
      try {
        const view = await api<{ trees: Tree[]; scores: RiskScore[]; inspections: Inspection[]; jobs: AnalysisJob[] }>('auth/farm-data');
        if (current !== request.current) return;
        setTrees(view.trees); setScores(view.scores); setMissions(view.inspections); setAnalyses(view.jobs); setErrors([]);
      } catch (e) {
        if (current !== request.current) return;
        setTrees([]); setScores([]); setMissions([]); setAnalyses([]); setErrors([errorMessage(e)]);
      } finally { if (current === request.current) setLoading(false); }
      return;
    }
    const results = await Promise.allSettled([
      api<{ trees: Tree[] }>('tracking/api/trees'),
      api<{ scores: RiskScore[] }>('risk/api/risk-scores'),
      api<{ inspections: Inspection[] }>('inspections/api/inspections'),
      api<{ jobs: AnalysisJob[] }>('changes/api/tree-changes/jobs')
    ]);
    if (current !== request.current) return;
    const failures: string[] = [];
    const [t, r, m, a] = results;
    if (t.status === 'fulfilled') setTrees(t.value.trees)
    else { setTrees([]); failures.push('Suivi : ' + errorMessage(t.reason)); }
    if (r.status === 'fulfilled') setScores(r.value.scores)
    else { setScores([]); failures.push('Risques : ' + errorMessage(r.reason)); }
    if (m.status === 'fulfilled') setMissions(m.value.inspections)
    else { setMissions([]); failures.push('Inspections : ' + errorMessage(m.reason)); }
    if (a.status === 'fulfilled') setAnalyses(a.value.jobs)
    else { setAnalyses([]); failures.push('Analyses : ' + errorMessage(a.reason)); }
    setErrors(failures); setLoading(false);
  }, [role]);
  useEffect(() => {
    void refresh();
    const changed = () => { void refresh(); };
    window.addEventListener('olv6-data-changed', changed);
    return () => window.removeEventListener('olv6-data-changed', changed);
  }, [refresh]);
  return { trees, scores, missions, analyses, errors, loading, refresh };
}

export type LiveData = ReturnType<typeof useLiveData>;
export const yearsFor = (trees: Tree[], scores: RiskScore[]) => [...new Set([
  ...trees.flatMap(t => t.observations.map(o => o.date.slice(0, 4))),
  ...scores.map(s => s.date.slice(0, 4))
])].sort().reverse();
export const inYear = (date: string, year: string) => year === 'all' || date.startsWith(year + '-');
export const latestObservation = (tree: Tree, year: string) => [...tree.observations]
  .filter(o => inYear(o.date, year)).sort((a,b) => b.date.localeCompare(a.date))[0];
export const latestScore = (scores: RiskScore[], id: string, year: string) => [...scores]
  .filter(s => s.tree_id === id && inYear(s.date, year)).sort((a,b) => b.date.localeCompare(a.date))[0];
export const decimal = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
