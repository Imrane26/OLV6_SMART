"""Submit one demo job and wait for its result. Writes to the change H2 database."""
import json
import os
import time
from urllib.request import Request, urlopen
from uuid import uuid4
from jwt_test_client import bearer

BASE = f"http://{os.environ.get('SERVICE_HOST', 'localhost')}:8002/api/tree-changes/async-jobs"


def call(url, body=None, request_id=None):
    headers = {"Content-Type": "application/json", "Authorization": bearer()}
    if request_id:
        headers["X-Request-ID"] = request_id
    req = Request(url, data=None if body is None else json.dumps(body).encode(), headers=headers)
    with urlopen(req, timeout=15) as response:
        return json.load(response)


def main():
    rid = "async-" + str(uuid4())
    job = call(BASE, {
        "parcelId": "demo-async", "dateFrom": "2024-01-01", "dateTo": "2025-01-01",
        "trees": [{"tree_id": "T1", "indicators": {"crown_loss": 0.8, "vigor_loss": 0.7}}],
    }, rid)
    deadline = time.monotonic() + int(os.environ.get("ASYNC_TIMEOUT_SECONDS", "300"))
    while time.monotonic() < deadline:
        job = call(BASE + "/" + job["job_id"])
        if job["status"] == "completed":
            assert job["result"]["trees"][0]["tree_id"] == "T1"
            print("OK : tâche terminée", job["job_id"], "requestId", rid)
            return
        if job["status"] == "failed":
            raise RuntimeError("Analyse échouée : " + str(job))
        time.sleep(1)
    raise TimeoutError("Tâche encore en attente : " + str(job["job_id"]))


if __name__ == "__main__":
    main()
