export type Session = { token: string; username: string; role: string; expiresAt: number };
const KEY = 'olv6-session';
export const roleLabel = (role: string) => role === 'ADMIN' ? 'Administrateur' :
  role === 'AGRICULTEUR' ? 'Agriculteur' : 'Agronome';

export function readSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (!s.token || !s.username || !s.role || !Number.isFinite(s.expiresAt) || s.expiresAt <= Date.now()) {
      sessionStorage.removeItem(KEY); return null;
    }
    return s;
  } catch { return null; }
}
export function saveSession(session: Session) {
  sessionStorage.setItem(KEY, JSON.stringify(session));
  window.dispatchEvent(new Event('olv6-session-changed'));
}
export function clearSession() {
  sessionStorage.removeItem(KEY);
  window.dispatchEvent(new Event('olv6-session-changed'));
}
export async function login(username: string, password: string) {
  const response = await fetch('/gateway/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password })
  });
  if (!response.ok) throw new Error(response.status === 401 ? 'Identifiants invalides ou connexion temporairement limitée.' : 'Service de connexion indisponible.');
  const data = await response.json() as { access_token: string; username: string; role: string; expires_in: number };
  if (!data.access_token || !data.username || !data.role || !data.expires_in) throw new Error('Réponse de connexion invalide.');
  saveSession({ token: data.access_token, username: data.username, role: data.role, expiresAt: Date.now() + data.expires_in * 1000 });
}
