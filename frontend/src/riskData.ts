import type { RiskScore } from './api';

export const riskLabels: Record<string, string> = {
  candidate_a_inspecter: 'À inspecter',
  surveillance: 'Surveillance',
  variation_saisonniere: 'Variation saisonnière'
};

export const riskLabel = (status: string) => riskLabels[status] || status;
export const riskTone = (status?: string) => status === 'candidate_a_inspecter' ? 'priority'
  : status === 'surveillance' ? 'watch' : 'neutral';

export function currentScores(scores: RiskScore[], year: string) {
  const byTree = new Map<string, RiskScore>();
  [...scores].filter(s => year === 'all' || s.date.startsWith(year + '-'))
    .sort((a,b) => b.date.localeCompare(a.date))
    .forEach(s => { if (!byTree.has(s.tree_id)) byTree.set(s.tree_id, s); });
  return [...byTree.values()];
}
