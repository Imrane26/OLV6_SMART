import json
import unittest
from uuid import uuid4
from services.queue_worker import process_message


class QueueWorkerTests(unittest.TestCase):
    def setUp(self):
        self.job_id = str(uuid4())
        self.envelope = {"job_id": self.job_id, "request_id": "test-123", "payload": {"trees": []}}

    def test_completed(self):
        result = process_message(json.dumps(self.envelope), lambda payload: {"trees": []})
        self.assertEqual(result["job_id"], self.job_id)
        self.assertEqual(result["request_id"], "test-123")
        self.assertEqual(result["status"], "completed")

    def test_invalid_envelope(self):
        for raw in (b"invalid", b"{}", b"null", b'{"job_id":"invalid"}'):
            self.assertIsNone(process_message(raw))

    def test_analysis_failure(self):
        def fail(payload):
            raise ValueError("invalid")
        result = process_message(json.dumps(self.envelope), fail)
        self.assertEqual(result["status"], "failed")
        self.assertNotIn("result", result)


if __name__ == "__main__":
    unittest.main()
