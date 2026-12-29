"""Wait until all services report ready, without writing application data."""
from pathlib import Path
import os
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]


def main():
    deadline = time.monotonic() + int(os.environ.get("READY_TIMEOUT_SECONDS", "900"))
    while True:
        result = subprocess.run(
            [sys.executable, "validate_services.py", "--ready"],
            cwd=ROOT, capture_output=True, text=True,
        )
        if result.returncode == 0:
            print(result.stdout, end="", flush=True)
            return
        if time.monotonic() >= deadline:
            print(result.stdout, end="")
            print(result.stderr, end="", file=sys.stderr)
            raise SystemExit("Services not ready before timeout")
        time.sleep(5)


if __name__ == "__main__":
    main()
