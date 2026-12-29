import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api';
import { roleLabel } from '../auth';

type User = { username: string; role: string; parcels: string[] };
export function UserAdmin({ openCreate }: { openCreate: () => void }) {
  const [users, setUsers] = useState<User[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function saveParcels(e: React.FormEvent<HTMLFormElement>, username: string) {
    e.preventDefault();
    const parcels = String(new FormData(e.currentTarget).get('parcels') || '').split(/[\s,;]+/).filter(Boolean);
    setBusy(true); setMessage('');
    try {
      await api('auth/users/' + encodeURIComponent(username) + '/parcels', { parcels });
      setUsers(old => old.map(u => u.username === username ? { ...u, parcels } : u));
      setEditing(null); setMessage('Affectation enregistrée.');
    } catch (err) { setMessage(errorMessage(err)); } finally { setBusy(false); }
  }
  useEffect(() => {
    let active = true;
    api<{ users: User[] }>('auth/users').then(r => { if (active) setUsers(r.users); })
      .catch(e => { if (active) setMessage(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return <section className="panel operation-panel"><h2>Comptes et rôles</h2>
    {loading && <p role="status">Chargement des comptes…</p>}
    <div className="table-scroll"><table className="data-table"><thead><tr><th>Identifiant</th><th>Rôle</th><th>Parcelles</th></tr></thead>
      <tbody>{users.map(u => <tr key={u.username}><td>{u.username}</td><td>{roleLabel(u.role)}</td><td>
        {u.role === 'AGRICULTEUR' ? editing === u.username ?
          <form onSubmit={e => void saveParcels(e, u.username)}>
            <input name="parcels" aria-label="Identifiants des parcelles" defaultValue={(u.parcels || []).join(', ')}/>
            <button className="text-button" disabled={busy}>Enregistrer</button>
            <button type="button" className="text-button" onClick={() => setEditing(null)}>Annuler</button>
          </form> : <><span>{(u.parcels || []).join(', ') || 'Aucune'}</span>{' '}
            <button className="text-button" onClick={() => setEditing(u.username)}>Modifier</button></> : '—'}
      </td></tr>)}</tbody></table></div>
    <button className="primary-button" onClick={openCreate}>Créer un compte</button>
    {message && <p role="status">{message}</p>}
  </section>;
}
