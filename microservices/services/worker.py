"""Image registration and optional ONNX inference. Imports are lazy."""
import base64
import os
from functools import lru_cache
from .core import score, number


def decode_image(value):
    import cv2
    import numpy as np
    data = base64.b64decode(value, validate=True)
    image = cv2.imdecode(np.frombuffer(data, dtype=np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise ValueError('Image invalide')
    return image


def register(before, after):
    import cv2
    import numpy as np
    orb = cv2.ORB_create(nfeatures=3000)
    ka, da = orb.detectAndCompute(cv2.cvtColor(before, cv2.COLOR_BGR2GRAY), None)
    kb, db = orb.detectAndCompute(cv2.cvtColor(after, cv2.COLOR_BGR2GRAY), None)
    if da is None or db is None:
        raise ValueError('Points homologues insuffisants')
    pairs = cv2.BFMatcher(cv2.NORM_HAMMING).knnMatch(db, da, k=2)
    good = [m for pair in pairs if len(pair) == 2 for m, n in [pair] if m.distance < 0.75*n.distance]
    if len(good) < 4:
        raise ValueError('Recalage impossible : moins de quatre correspondances')
    src = np.float32([kb[m.queryIdx].pt for m in good]).reshape(-1, 1, 2)
    dst = np.float32([ka[m.trainIdx].pt for m in good]).reshape(-1, 1, 2)
    h, mask = cv2.findHomography(src, dst, cv2.RANSAC, 3.0)
    if h is None or mask is None or int(mask.sum()) < 4:
        raise ValueError('Homographie non fiable')
    aligned = cv2.warpPerspective(after, h, (before.shape[1], before.shape[0]))
    projected = cv2.perspectiveTransform(src, h)
    error = float(np.linalg.norm(projected-dst, axis=2).reshape(-1)[mask.reshape(-1)>0].mean())
    return aligned, dict(homography=h.tolist(), inliers=int(mask.sum()), reprojection_error_px=error)


@lru_cache(maxsize=1)
def model_session(path):
    """Reuse the CPU session across requests."""
    import onnxruntime as ort
    return ort.InferenceSession(path, providers=['CPUExecutionProvider'])


def onnx_distance(before, after):
    import cv2
    import numpy as np
    session = model_session(os.environ['SIAMESE_ONNX'])
    inputs = session.get_inputs()
    if len(inputs) != 2:
        raise ValueError('Le modèle ONNX doit recevoir deux tenseurs NCHW')
    by_name = {inp.name: inp for inp in inputs}
    if set(by_name) == {'before', 'after'}:
        inputs = [by_name['before'], by_name['after']]
    tensors = []
    for image, inp in zip((before, after), inputs):
        shape = inp.shape
        if len(shape) != 4 or shape[1] != 3:
            raise ValueError('Entrée ONNX attendue : NCHW RGB à trois canaux')
        h = shape[2] if isinstance(shape[2], int) else 64
        w = shape[3] if isinstance(shape[3], int) else 64
        rgb = cv2.cvtColor(cv2.resize(image, (w, h)), cv2.COLOR_BGR2RGB)
        tensors.append((rgb.astype('float32') / 255).transpose(2, 0, 1)[None])
    result = session.run(None, {i.name: t for i, t in zip(inputs, tensors)})
    if len(result) == 2:
        distance = float(np.linalg.norm(result[0]-result[1]))
    elif len(result) == 1 and result[0].size == 1:
        distance = float(result[0].reshape(-1)[0])
    else:
        raise ValueError('Sortie ONNX attendue : distance scalaire ou deux embeddings')
    if not np.isfinite(distance):
        raise ValueError('Distance ONNX non finie')
    return min(1.0, max(0.0, distance))


def analyze(body):
    records = body.get('trees', [])
    if not isinstance(records, list) or not records:
        raise ValueError('trees doit contenir au moins un arbre')
    output = []
    for tree in records:
        tree_id = str(tree['tree_id'])
        indicators = dict(tree.get('indicators', {}))
        details = {}
        if 'imageBefore' in tree or 'imageAfter' in tree:
            if not tree.get('imageBefore') or not tree.get('imageAfter'):
                raise ValueError('Deux images sont requises')
            before = decode_image(tree['imageBefore'])
            after = decode_image(tree['imageAfter'])
            aligned, details = register(before, after)
            import cv2
            import numpy as np
            overlap = cv2.warpPerspective(np.ones(after.shape[:2], dtype='uint8'),
                                          np.asarray(details['homography']),
                                          (before.shape[1], before.shape[0])) > 0
            details['overlap_fraction'] = float(overlap.mean())
            if details['overlap_fraction'] < 0.5:
                raise ValueError('Recouvrement insuffisant après recalage')
            indicators.update(spectral_indicators(tree, details))
            if os.environ.get('SIAMESE_ONNX'):
                aligned_for_model = aligned.copy()
                aligned_for_model[~overlap] = before[~overlap]
                indicators['image_distance'] = onnx_distance(before, aligned_for_model)
                details['model'] = 'onnx'
                details['model_provenance'] = os.environ.get('MODEL_PROVENANCE', 'unspecified')
            else:
                indicators['image_distance'] = float(np.abs(before[overlap].astype('float32')-aligned[overlap].astype('float32')).mean()/255)
                details['model'] = 'pixel_difference_baseline'
        if 'series' in tree:
            details['cusum'] = cusum(tree['series'])
            from .comparison import compare
            details['comparison'] = compare(tree['series'])
        score(indicators)
        output.append(dict(tree_id=tree_id, indicators=indicators, details=details))
    return {'trees': output}


def export_onnx(model, example_inputs, output_path):
    """Export a supplied trained PyTorch Siamese model in evaluation mode."""
    import torch
    model.eval()
    torch.onnx.export(model, example_inputs, output_path, input_names=['before', 'after'],
                      opset_version=17, dynamo=False)


def cusum(series, drift=0.02, threshold=0.3):
    """One-sided CUSUM for decreases relative to the first observation."""
    if not isinstance(series, list) or len(series) < 2:
        raise ValueError('series doit contenir au moins deux valeurs')
    values = [number(v, 'series') for v in series]
    total = 0.0
    alerts = []
    for i, value in enumerate(values[1:], 1):
        total = max(0.0, total + values[0] - value - drift)
        if total >= threshold:
            alerts.append(i)
    return {'statistic': total, 'alert_indices': alerts, 'threshold': threshold}


def spectral_indicators(tree, registration):
    import cv2
    import numpy as np
    result = {}
    h = np.asarray(registration['homography'], dtype='float64')
    def gray(key):
        return cv2.cvtColor(decode_image(tree[key]), cv2.COLOR_BGR2GRAY)
    if 'crownMaskBefore' in tree and 'crownMaskAfter' in tree:
        before = gray('crownMaskBefore')
        after = cv2.warpPerspective(gray('crownMaskAfter'), h, (before.shape[1], before.shape[0]), flags=cv2.INTER_NEAREST)
        a, b = int((before > 127).sum()), int((after > 127).sum())
        if a:
            result['crown_loss'] = min(1.0, max(0.0, (a-b)/a))
    keys = ('redBefore', 'nirBefore', 'redAfter', 'nirAfter')
    if all(k in tree for k in keys):
        red0, nir0, red1, nir1 = [gray(k).astype('float32') for k in keys]
        if red0.shape != nir0.shape or red1.shape != nir1.shape:
            raise ValueError('Dimensions des bandes incompatibles')
        size = (red0.shape[1], red0.shape[0])
        red1, nir1 = [cv2.warpPerspective(a, h, size) for a in (red1, nir1)]
        ndvi0 = (nir0-red0)/(nir0+red0+1e-6)
        ndvi1 = (nir1-red1)/(nir1+red1+1e-6)
        valid = ((nir0+red0)>0) & ((nir1+red1)>0)
        if valid.any():
            result['vigor_loss'] = min(1.0, max(0.0, float((ndvi0[valid]-ndvi1[valid]).mean()/2)))
    return result
