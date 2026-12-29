import { readSession, clearSession } from './auth';

export async function api<T>(path: string, body?: unknown, notify = true): Promise<T> {
  const token = readSession()?.token;
  let response: Response;
  try { response = await fetch('/gateway/' + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body)
  }); } catch { throw new Error('Service inaccessible. Vérifiez la connexion puis réessayez.'); }
  const data = await response.json().catch(() => null);
  if (response.status === 401) clearSession();
  if (!response.ok) {
    const fallback = response.status >= 500 ? 'Service temporairement indisponible. Réessayez dans un instant.'
      : response.status === 403 ? 'Vous ne disposez pas des droits nécessaires.'
      : 'La demande n’a pas abouti. Vérifiez les informations saisies.';
    throw new Error(response.status >= 500 ? fallback :
      typeof data?.error === 'string' ? data.error : typeof data?.detail === 'string' ? data.detail : fallback);
  }
  if (body !== undefined && notify) window.dispatchEvent(new Event('olv6-data-changed'));
  return data as T;
}
export const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Erreur inconnue';
export interface Observation { date: string; parcelId: string; x: number; y: number; ndvi?: number; spad?: number; source?: string; crs?: string }
export interface Tree { tree_id: string; observations: Observation[] }
export interface Confirmation { decision_id: string; tree_id: string; label: string; date: string; notes: string; photos: string[] }
export interface Inspection { inspection_id: string; tree_ids: string[]; status: string; confirmations: Confirmation[] }
export interface RiskScore { tree_id: string; date: string; score: number; status: string }
export interface AnalysisJob {
  job_id: string; parcelId: string; dateFrom: string; dateTo: string; createdAt?: string;
  result: { trees: { tree_id: string; indicators: Record<string, number>; details: {
    model?: string; model_provenance?: string; comparison?: { recovery?: { status: string } };
  } }[] };
}
