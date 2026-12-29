import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../api';
import { PageHeader } from '../components/PageHeader';
import { PasswordField } from '../components/PasswordField';

export function AccountCreatePage() {
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [formVersion, setFormVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState('AGRONOME');
  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    setSuccess(false); setMessage('');
    const password = String(f.get('password'));
    if (new TextEncoder().encode(password).length > 72) {
      setMessage('Le mot de passe ne doit pas dépasser 72 octets.'); return;
    }
    if (f.get('password') !== f.get('confirm')) { setMessage('Les mots de passe ne correspondent pas.'); return; }
    setBusy(true); setMessage('');
    try {
      const parcels = role === 'AGRICULTEUR' ? String(f.get('parcels') || '').split(/[\s,;]+/).filter(Boolean) : [];
      await api('auth/users', { username: String(f.get('username')).trim(), password: f.get('password'), role, parcels });
      form.reset(); setFormVersion(v => v + 1); setSuccess(true); setMessage('Le compte a été créé.');
    } catch (err) { setMessage(errorMessage(err)); } finally { setBusy(false); }
  }
  return <><PageHeader demo={false} title="Création de compte" subtitle="Donnez accès à un membre de l’équipe."/>
    <section className="panel operation-panel account-form-panel">
      <h2>Nouveau compte</h2>
      <form className="account-form" onSubmit={create} key={formVersion}>
        <label>Identifiant<input name="username" required minLength={3} maxLength={100} autoComplete="off" pattern={'[a-zA-Z0-9_.\\-]+'}/>
          <small>3 caractères minimum, lettres, chiffres, points, tirets ou tirets bas.</small></label>
        <label>Rôle<select name="role" value={role} onChange={e => setRole(e.target.value)}><option value="AGRONOME">Agronome</option><option value="AGRICULTEUR">Agriculteur</option><option value="ADMIN">Administrateur</option></select></label>
        {role === 'AGRICULTEUR' && <label>Parcelles affectées
          <input name="parcels" placeholder="OLEA-SETTAT, OLEA-FBS"/>
          <small>Identifiants séparés par une virgule. Sans affectation, aucune donnée ne sera visible.</small>
        </label>}
        <small>Un administrateur peut également créer des comptes.</small>
        <PasswordField label="Mot de passe" name="password" minLength={12} autoComplete="new-password"/>
        <small>Au moins 12 caractères.</small>
        <PasswordField label="Confirmer le mot de passe" name="confirm" autoComplete="new-password"/>
        {message && <p className={success ? 'form-success' : 'form-error'} role={success ? 'status' : 'alert'}>{message}</p>}
        <button className="primary-button" disabled={busy}>{busy ? 'Création en cours…' : 'Créer le compte'}</button>
      </form>
    </section>
  </>;
}
