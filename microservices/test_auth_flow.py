"""Integration check. Creates one temporary test account in the target H2 database."""
import json
import os
import secrets
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

BASE = f"http://{os.environ.get('SERVICE_HOST', 'localhost')}:8080"


def request(path, body=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = Request(BASE + path, None if body is None else json.dumps(body).encode(), headers)
    try:
        with urlopen(req, timeout=15) as response:
            return response.status, json.load(response)
    except HTTPError as exc:
        return exc.code, None


def main():
    user, password = os.environ["OLV6_TEST_USERNAME"], os.environ["OLV6_TEST_PASSWORD"]
    deadline = time.monotonic() + 90
    while True:
        try:
            status, login = request("/auth/login", {"username": user, "password": password})
            if status == 200:
                break
            if status not in (502, 503) or time.monotonic() >= deadline:
                raise AssertionError(f"Login failed: HTTP {status}")
        except (URLError, TimeoutError):
            if time.monotonic() >= deadline:
                raise
        time.sleep(2)
    token = login["access_token"]
    assert request("/tracking/api/trees")[0] in (401, 403)
    assert request("/tracking/api/trees", token="invalid")[0] in (401, 403)
    assert request("/tracking/api/trees", token=token)[0] == 200
    assert request("/auth/users", token=token)[0] == 200
    other = "ci-" + secrets.token_hex(6)
    other_password = secrets.token_urlsafe(24)
    assert request("/auth/users", {"username": other, "password": other_password, "role": "AGRONOME"}, token)[0] == 201
    status, login = request("/auth/login", {"username": other, "password": other_password})
    assert status == 200
    assert request("/auth/users", token=login["access_token"])[0] == 403
    suffix = secrets.token_hex(5)
    farmer, farmer_password = "farmer-" + suffix, secrets.token_urlsafe(24)
    parcel, other_parcel = "CI-P-" + suffix, "CI-Q-" + suffix
    tree, other_tree = "CI-T-" + suffix, "CI-U-" + suffix
    for tree_id, parcel_id in ((tree, parcel), (other_tree, other_parcel)):
        assert request("/tracking/api/trees/" + tree_id + "/observations",
                       {"parcelId": parcel_id, "date": "2025-01-01", "x": 1, "y": 2}, token)[0] == 200
    assert request("/auth/users", {"username": farmer, "password": farmer_password,
                                   "role": "AGRICULTEUR", "parcels": [parcel]}, token)[0] == 201
    status, session = request("/auth/login", {"username": farmer, "password": farmer_password})
    assert status == 200
    farmer_token = session["access_token"]
    status, view = request("/auth/farm-data", token=farmer_token)
    assert status == 200
    ids = {t["tree_id"] for t in view["trees"]}
    assert tree in ids and other_tree not in ids
    assert request("/tracking/api/trees", token=farmer_token)[0] == 403
    assert request("/risk/api/risk-scores", {}, farmer_token)[0] == 403
    assert request("/auth/users", token=farmer_token)[0] == 403
    assert request("/auth/users/" + farmer + "/parcels", {"parcels": [other_parcel]}, farmer_token)[0] == 403
    assert request("/auth/users/" + farmer + "/parcels", {"parcels": [other_parcel]}, token)[0] == 200
    status, view = request("/auth/farm-data", token=farmer_token)
    assert status == 200 and {t["tree_id"] for t in view["trees"]} == {other_tree}
    print("OK : JWT, rôles, accès agriculteur et isolation des parcelles")


if __name__ == "__main__":
    main()
