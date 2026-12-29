import unittest
from unittest.mock import Mock, patch
from services.worker import analyze, cusum, model_session

class WorkerTests(unittest.TestCase):
    def test_model_session_reused(self):
        runtime = Mock()
        model_session.cache_clear()
        try:
            with patch.dict("sys.modules", {"onnxruntime": runtime}):
                first = model_session("example.onnx")
                self.assertIs(first, model_session("example.onnx"))
                runtime.InferenceSession.assert_called_once_with(
                    "example.onnx", providers=["CPUExecutionProvider"])
        finally:
            model_session.cache_clear()

    def test_indicators(self):
        result = analyze({"trees": [{"tree_id": "T1", "indicators": {"crown_loss": 0.8}}]})
        self.assertEqual(result["trees"][0]["tree_id"], "T1")

    def test_cusum(self):
        self.assertTrue(cusum([0.8, 0.5, 0.3])["alert_indices"])

    def test_invalid(self):
        with self.assertRaises(ValueError):
            analyze({"trees": [{"tree_id": "T1", "indicators": {"crown_loss": 2}}]})

if __name__ == "__main__":
    unittest.main()
