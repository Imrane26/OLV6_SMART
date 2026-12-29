import unittest
from uuid import UUID
from services.request_id import request_id


class RequestIdTests(unittest.TestCase):
    def test_valid_id(self):
        self.assertEqual(request_id("test-123"), "test-123")

    def test_invalid_ids_are_replaced(self):
        for value in (None, "", "bad id", "x" * 65, "bad\nheader"):
            UUID(request_id(value))


if __name__ == "__main__":
    unittest.main()
