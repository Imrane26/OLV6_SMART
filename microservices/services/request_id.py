"""Validate request IDs before putting them in headers or logs."""
import re
from uuid import uuid4


def request_id(value):
    if value and re.fullmatch(r"[A-Za-z0-9_-]{1,64}", value):
        return value
    return str(uuid4())
