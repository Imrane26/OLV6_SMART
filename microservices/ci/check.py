"""Wait for the isolated stack, then verify readiness and the async flow."""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    subprocess.run([sys.executable, "ci/wait_ready.py"], cwd=ROOT, check=True)
    subprocess.run([sys.executable, "test_auth_flow.py"], cwd=ROOT, check=True)
    subprocess.run([sys.executable, "test_async_flow.py"], cwd=ROOT, check=True)


if __name__ == "__main__":
    main()
