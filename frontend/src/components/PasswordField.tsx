import { useState } from 'react';

export function PasswordField({ label, name, autoComplete, minLength, maxLength }: {
  label: string; name: string; autoComplete: string; minLength?: number; maxLength?: number;
}) {
  const [visible, setVisible] = useState(false);
  return <div className="password-field">
    <label htmlFor={name}>{label}</label>
    <div className="password-input">
      <input id={name} name={name} type={visible ? 'text' : 'password'} required
        autoComplete={autoComplete} minLength={minLength} maxLength={maxLength}/>
      <button type="button" className="password-toggle" aria-label={`${visible ? 'Masquer' : 'Afficher'} ${name === 'confirm' ? 'la confirmation' : 'le mot de passe'}`}
        aria-pressed={visible} onClick={() => setVisible(v => !v)}>{visible ? 'Masquer' : 'Afficher'}</button>
    </div>
  </div>;
}
