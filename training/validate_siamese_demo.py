"""Validate the exported model and the worker over localhost HTTP."""
import base64
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

import numpy as np
import onnx
import onnxruntime as ort
from PIL import Image
import torch

if __package__:
    from .train_siamese_demo import SiameseDemo
else:
    from train_siamese_demo import SiameseDemo


def main():
    root = Path(__file__).resolve().parents[1]
    model = root / 'microservices/models/siamese-demo.onnx'
    example = root / 'training/artifacts/temporal-example'
    onnx.checker.check_model(onnx.load(str(model)))
    net = SiameseDemo()
    net.load_state_dict(torch.load(model.with_suffix('.pt'), map_location='cpu', weights_only=True))
    net.eval()
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    session = ort.InferenceSession(str(model), sess_options=options, providers=['CPUExecutionProvider'])
    def tensor(path):
        with Image.open(path) as im:
            return (np.asarray(im.convert('RGB').resize((32, 32))).astype('float32') / 255).transpose(2, 0, 1)[None]
    a, b = tensor(example / 'avant-source.jpg'), tensor(example / 'apres-simulation.jpg')
    with torch.no_grad():
        expected = net(torch.from_numpy(a), torch.from_numpy(b)).numpy()
    actual = session.run(None, {'before': a, 'after': b})[0]
    np.testing.assert_allclose(actual, expected, atol=1e-5, rtol=1e-4)
    def encoded(name):
        return base64.b64encode((example / name).read_bytes()).decode('ascii')
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        port = sock.getsockname()[1]
    env = dict(os.environ, SIAMESE_ONNX=str(model), MODEL_PROVENANCE='synthetic_demo', RABBITMQ_ENABLED='false')
    flags = subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0
    proc = subprocess.Popen([sys.executable, '-m', 'uvicorn', 'services.worker_app:app', '--host', '127.0.0.1',
                             '--port', str(port), '--log-level', 'error'], cwd=root / 'microservices',
                            env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=flags)
    try:
        base = f'http://127.0.0.1:{port}'
        for _ in range(100):
            if proc.poll() is not None:
                raise RuntimeError('Le worker HTTP a quitté prématurément')
            try:
                with urlopen(base + '/health', timeout=1) as res:
                    assert json.load(res)['status'] == 'ok'
                break
            except (URLError, TimeoutError):
                time.sleep(.2)
        else:
            raise RuntimeError('Le worker HTTP ne répond pas')
        body = {'trees': [{'tree_id': 'demo', 'imageBefore': encoded('avant-source.jpg'),
                           'imageAfter': encoded('apres-simulation.jpg')}]}
        req = Request(base + '/analyze', data=json.dumps(body).encode(), method='POST',
                      headers={'Content-Type': 'application/json', 'X-Request-ID': 'temporal-demo-check'})
        with urlopen(req, timeout=30) as res:
            assert res.headers['X-Request-ID'] == 'temporal-demo-check'
            result = json.load(res)['trees'][0]
        assert result['details']['model'] == 'onnx'
        assert result['details']['model_provenance'] == 'synthetic_demo'
        assert 0 <= result['indicators']['image_distance'] <= 1
        bad = Request(base + '/analyze', data=json.dumps({'trees': [{'tree_id': 'demo', 'imageBefore': 'bad'}]}).encode(),
                      method='POST', headers={'Content-Type': 'application/json'})
        try:
            urlopen(bad, timeout=10)
        except HTTPError as exc:
            assert exc.code == 422
        else:
            raise AssertionError('Une paire incomplète aurait dû être refusée')
        print(json.dumps({'onnx_vs_torch': 'ok', 'http_worker': 'ok', 'invalid_pair': 422,
                          'image_distance': result['indicators']['image_distance'],
                          'registration_inliers': result['details']['inliers']}, indent=2))
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=10)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()


if __name__ == '__main__':
    main()
