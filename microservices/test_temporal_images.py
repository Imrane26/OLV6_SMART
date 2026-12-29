import base64
import os
import unittest
from pathlib import Path
from unittest.mock import patch

import cv2
import numpy as np

from services.worker import analyze, model_session


def encode(image):
    ok, data = cv2.imencode('.png', image)
    assert ok
    return base64.b64encode(data).decode('ascii')


class TemporalImageTests(unittest.TestCase):
    def setUp(self):
        self.image = np.random.default_rng(42).integers(0, 256, (256, 256, 3), dtype=np.uint8)

    def test_baseline_registered_identical(self):
        data = encode(self.image)
        with patch.dict(os.environ, {'SIAMESE_ONNX': ''}):
            result = analyze({'trees': [{'tree_id': 'T1', 'imageBefore': data, 'imageAfter': data}]})['trees'][0]
        self.assertEqual(result['details']['model'], 'pixel_difference_baseline')
        self.assertLess(result['indicators']['image_distance'], .01)
        self.assertGreater(result['details']['overlap_fraction'], .9)

    def test_missing_or_unregistrable(self):
        with self.assertRaises(ValueError):
            analyze({'trees': [{'tree_id': 'T1', 'imageBefore': encode(self.image)}]})
        blank = encode(np.zeros_like(self.image))
        with self.assertRaises(ValueError):
            analyze({'trees': [{'tree_id': 'T1', 'imageBefore': blank, 'imageAfter': blank}]})

    def test_onnx_demo_when_present(self):
        model = Path(__file__).parent / 'models' / 'siamese-demo.onnx'
        if not model.is_file():
            self.skipTest('Modèle de démonstration absent')
        data = encode(self.image)
        with patch.dict(os.environ, {'SIAMESE_ONNX': str(model), 'MODEL_PROVENANCE': 'synthetic_demo'}):
            result = analyze({'trees': [{'tree_id': 'T1', 'imageBefore': data, 'imageAfter': data}]})['trees'][0]
        model_session.cache_clear()
        self.assertEqual(result['details']['model'], 'onnx')
        self.assertEqual(result['details']['model_provenance'], 'synthetic_demo')
        self.assertLess(result['indicators']['image_distance'], .01)


if __name__ == '__main__':
    unittest.main()
