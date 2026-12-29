"""Check running services without writing data unless --smoke is requested."""
import argparse
import os
import subprocess
import sys
from pathlib import Path

from test_swagger import EXPECTED, fetch, verify
import json


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--smoke", action="store_true",
                        help="Run the end-to-end scenario; creates demo data in H2.")
    parser.add_argument("--ready", action="store_true",
                        help="Also check database and worker readiness on Java services.")
    args = parser.parse_args()
    failures = []
    for port in range(8001, 8006):
        base = f"http://{os.environ.get('SERVICE_HOST', 'localhost')}:{port}"
        try:
            health = json.loads(fetch(base, "/health"))
            if health.get("status") != "ok":
                raise ValueError(f"Unexpected health response: {health}")
            if port in EXPECTED:
                if args.ready:
                    ready = json.loads(fetch(base, "/ready"))
                    if ready.get("status") != "ready":
                        raise ValueError(f"Unexpected readiness response: {ready}")
                verify(base, EXPECTED[port])
            print(f"OK {port}")
        except (OSError, ValueError, KeyError, AssertionError) as exc:
            failures.append(port)
            print(f"FAIL {port}: {exc}", file=sys.stderr)
    if failures:
        return 1
    if args.smoke:
        return subprocess.run([sys.executable, "smoke_test.py"],
                              cwd=Path(__file__).resolve().parent).returncode
    return 0


if __name__ == "__main__":
    sys.exit(main())
