import { useEffect, useState } from 'react';
import { errorMessage } from '../api';
import { OLEA_SOURCE } from '../fieldData';
import { importSettat } from '../settatImport';

export function SettatImport() {
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  async function start() {
    setRunning(true);
    setFailed(false);
    setMessage('Vérification des observations…');
    try {
      const result = await importSettat((n, total) => setMessage('Import : ' + n + ' / ' + total));
      setMessage(result.added + ' observation(s) ajoutée(s), ' + result.present + ' déjà présente(s).');
    } catch (e) {
      setFailed(true);
      setMessage(errorMessage(e));
    } finally { setRunning(false); }
  }
  return <section className="panel operation-panel">
    <h2>Données de Settat</h2>
    <p>75 arbres, mesures SPAD des 2 et 27 octobre 2023. <a href={OLEA_SOURCE} target="_blank" rel="noreferrer">Source OLEA-PRED</a></p>
    <button className="primary-button" disabled={running} onClick={() => void start()}>
      {running ? 'Import en cours…' : 'Vérifier et importer les observations'}
    </button>
    {message && <p role={failed ? 'alert' : 'status'}>{message}</p>}
  </section>;
}

// Import the supplied reference data once per administrator session. The import
// checks existing observations and leaves conflicting records untouched.
export function SettatSync() {
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    importSettat().then(result => {
      if (active && result.added) setMessage('Settat : ' + result.added + ' observations ajoutées.');
    }).catch(e => {
      if (active) { setFailed(true); setMessage('Settat : ' + errorMessage(e) + ' Vérifiez l’import dans Administration.'); }
    });
    return () => { active = false; };
  }, []);
  if (!message) return null;
  return <div className="session-bar" role={failed ? 'alert' : 'status'}><span>{message}</span>
    <button className="text-button" onClick={() => setMessage('')}>Fermer</button></div>;
}
