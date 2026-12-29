"""Deploy a published local release and verify it through the gateway."""
import os
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
PROJECT = "olv6-release-local"
NAMESPACE = "localhost:5000/olv6"

# Run inside the published worker image on the release network.
CHECK = '''
import json, time
from urllib.request import urlopen
deadline = time.monotonic() + 600
while True:
    try:
        for port in range(8001, 8006):
            with urlopen(f"http://api-gateway:{port}/health", timeout=10) as response:
                assert json.load(response)["status"] == "ok"
            if port < 8005:
                with urlopen(f"http://api-gateway:{port}/ready", timeout=10) as response:
                    assert json.load(response)["status"] == "ready"
        print("Release ready: 8001–8005")
        break
    except (OSError, ValueError, KeyError, AssertionError) as error:
        if time.monotonic() >= deadline:
            raise SystemExit(f"Release not ready: {error}")
        time.sleep(5)
'''


def main():
    tag = os.environ.get("RELEASE_TAG", "")
    if not re.fullmatch(r"local-olv6-ci-[a-z0-9_-]+", tag):
        raise SystemExit("Set RELEASE_TAG to a published local build tag")
    env = os.environ.copy()
    env["IMAGE_NAMESPACE"] = NAMESPACE
    compose = ["docker", "compose", "-p", PROJECT, "-f", "compose.yaml",
               "-f", "compose.release.yaml", "-f", "compose.deploy-local.yaml"]

    def run(command):
        subprocess.run(command, cwd=ROOT, env=env, check=True)

    run(compose + ["config", "--quiet"])
    run(compose + ["up", "-d", "--no-build"])
    run(compose + ["ps"])
    try:
        run(["docker", "run", "--rm", "--network", f"{PROJECT}_default",
             "--entrypoint", "python3", f"{NAMESPACE}/worker:{tag}", "-c", CHECK])
    except subprocess.CalledProcessError:
        subprocess.run(compose + ["logs", "--no-color", "--tail=80"],
                       cwd=ROOT, env=env, check=False)
        raise
    print("Local deployment verified at http://localhost:18080")


if __name__ == "__main__":
    main()
