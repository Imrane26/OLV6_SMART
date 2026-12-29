"""Check Prometheus targets and Grafana health without writing data."""
import json
import time
from urllib.request import urlopen

EXPECTED = {"spring-tracking", "spring-change", "spring-risk", "spring-inspection", "worker", "gateway"}


def fetch(url):
    with urlopen(url, timeout=5) as response:
        return json.load(response)


def main():
    deadline = time.monotonic() + 120
    problem = "Démarrage en cours"
    while time.monotonic() < deadline:
        try:
            targets = fetch("http://localhost:9090/api/v1/targets")["data"]["activeTargets"]
            up = {t["labels"]["job"] for t in targets if t["health"] == "up"}
            grafana = fetch("http://localhost:3000/api/health")
            if EXPECTED <= up and grafana.get("database") == "ok":
                print("OK : cibles Prometheus et Grafana")
                return
            problem = f"Cibles manquantes ou indisponibles : {sorted(EXPECTED - up)} ; Grafana : {grafana}"
        except (OSError, ValueError, KeyError) as exc:
            problem = str(exc)
        time.sleep(3)
    raise SystemExit(problem)


if __name__ == "__main__":
    main()
