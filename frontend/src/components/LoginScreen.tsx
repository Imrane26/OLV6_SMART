import { useState, type FormEvent } from 'react';
import { login } from '../auth';
import { OliveMark } from '../icons';
import { PasswordField } from './PasswordField';

export function LoginScreen() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    try { await login(String(f.get('username')).trim(), String(f.get('password'))); }
    catch (err) { setError(err instanceof TypeError ? 'Le service de connexion est inaccessible. Réessaie dans un instant.' : err instanceof Error ? err.message : 'Connexion impossible.'); }
    finally { setBusy(false); }
  }
  return <main className="login-screen"><section className="login-card panel">
    <div className="brand"><OliveMark/><span>OLV6</span></div>
    <span className="login-caption">Observatoire des oliveraies</span>
    <h1>Connexion</h1><p>Accédez à votre espace de suivi.</p>
    <form onSubmit={submit}>
      <label>Identifiant<input name="username" autoComplete="username" required maxLength={100}/></label>
      <PasswordField label="Mot de passe" name="password" autoComplete="current-password" maxLength={100}/>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary-button" disabled={busy}>{busy ? 'Connexion en cours…' : 'Se connecter'}</button>
    </form>
    <p className="login-help">Pour obtenir un compte, adresse-toi à un administrateur OLV6.</p>
  </section></main>;
}
