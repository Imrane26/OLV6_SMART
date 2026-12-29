"""Obtain a test token using explicitly configured credentials."""
import json
import os
from urllib.request import Request, urlopen

_token = None


def bearer():
    global _token
    if _token:
        return "Bearer " + _token
    user = os.environ.get("OLV6_TEST_USERNAME")
    password = os.environ.get("OLV6_TEST_PASSWORD")
    if not user or not password:
        raise RuntimeError("Set OLV6_TEST_USERNAME and OLV6_TEST_PASSWORD for authenticated tests")
    host = os.environ.get("SERVICE_HOST", "localhost")
    request = Request(f"http://{host}:8080/auth/login",
                      json.dumps({"username": user, "password": password}).encode(),
                      {"Content-Type": "application/json"})
    with urlopen(request, timeout=30) as response:
        _token = json.load(response)["access_token"]
    return "Bearer " + _token
