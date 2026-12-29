import { useState, type FormEvent } from 'react';
import { api, errorMessage } from '../api';

type ImageResult = { indicators: { image_distance: number }; details: {
  model: string; model_provenance?: string; inliers: number; overlap_fraction?: number;
} };

function readImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 1_500_000)
    return Promise.reject(new Error('Choisis une image JPEG ou PNG de 1,5 Mo maximum.'));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('Lecture de l’image impossible.'));
    reader.readAsDataURL(file);
  });
}

export function ImageComparisonPanel({ tree = '', parcel = '' }: { tree?: string; parcel?: string }) {
  const [result, setResult] = useState<ImageResult | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setResult(null); setMessage('');
    try {
      const before = f.get('before'), after = f.get('after');
      if (!(before instanceof File) || !(after instanceof File) || !before.size || !after.size)
        throw new Error('Deux images sont requises.');
      const [imageBefore, imageAfter] = await Promise.all([readImage(before), readImage(after)]);
      const dateFrom = String(f.get('from')), dateTo = String(f.get('to'));
      if (dateFrom >= dateTo) throw new Error('La date finale doit suivre la date initiale.');
      const response = await api<{ result: { trees: ImageResult[] } }>('changes/api/tree-changes/jobs', {
        parcelId: f.get('parcel'), dateFrom, dateTo,
        trees: [{ tree_id: f.get('tree'), imageBefore, imageAfter }]
      });
      setResult(response.result.trees[0]);
    } catch (err) { setMessage(errorMessage(err)); } finally { setBusy(false); }
  }
  return <section className="panel operation-panel">
    <h2>Comparer deux images</h2>
    <p>Choisissez deux photos du même arbre, prises à des dates différentes. Les vues sont alignées avant la comparaison.</p>
    <form className="operation-form" onSubmit={submit} onChange={() => setResult(null)}>
      <label>Parcelle<input name="parcel" defaultValue={parcel} required /></label>
      <label>Arbre<input name="tree" defaultValue={tree} required /></label>
      <label>Date initiale<input name="from" type="date" required /></label>
      <label>Date finale<input name="to" type="date" required /></label>
      <label>Image avant<input name="before" type="file" accept="image/jpeg,image/png" required /></label>
      <label>Image après<input name="after" type="file" accept="image/jpeg,image/png" required /></label>
      <button className="text-button" disabled={busy}>{busy ? 'Comparaison en cours…' : 'Comparer les images'}</button>
    </form>
    {message && <p role="alert">{message}</p>}
    {result && <div role="status"><h3>Résultat de la comparaison</h3>
      <p>Distance de changement {result.indicators.image_distance.toFixed(3)} / 1</p>
      <p>Méthode {result.details.model === 'onnx' ? 'Modèle ONNX' : 'Différence de pixels'} · {result.details.inliers} points de recalage retenus</p>
      {result.details.model_provenance === 'synthetic_demo' && <p>Modèle entraîné sur des changements simulés. Ce score ne constitue pas un diagnostic.</p>}
      {result.details.model !== 'onnx' && <p>Comparaison de référence sans modèle entraîné.</p>}
    </div>}
  </section>;
}
