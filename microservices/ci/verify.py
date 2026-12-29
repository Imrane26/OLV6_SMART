"""Build and test an isolated Compose project on Windows or Linux."""
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]


def main():
    env = os.environ.copy()
    prefix = env.setdefault("CI_IMAGE_PREFIX", "olv6-ci-" + uuid4().hex)
    if not re.fullmatch(r"olv6-ci-[a-z0-9_-]+", prefix):
        raise SystemExit("CI_IMAGE_PREFIX must start with olv6-ci- and use lowercase letters or digits")
    print("CI project:", prefix, flush=True)

    def run(*args, check=True):
        return subprocess.run(args, cwd=ROOT, env=env, check=check)

    def compose(*args, check=True):
        return run("docker", "compose", "-p", prefix, "-f", "compose.yaml",
                   "-f", "compose.ci.yaml", *args, check=check)

    compose("config", "--quiet")
    run(sys.executable, "-m", "unittest", "test_mesh_config", "test_worker",
        "test_request_id", "test_queue_worker", "test_monitoring_config", "test_ci_pipeline")
    # Maven tests run in the Java image build.
    compose("build", "tree-tracking-service", "change-detection-worker", "mesh-init", "ci-check")
    if env.get("REQUIRE_TRIVY", "false").lower() == "true":
        if not shutil.which("trivy"):
            raise SystemExit("Trivy is required")
        (ROOT / "ci-artifacts").mkdir(exist_ok=True)
        run("trivy", "fs", "--scanners", "secret", "--exit-code", "1", ".")
        for kind in ("java", "worker", "mesh"):
            image = f"{prefix}-{kind}:local"
            run("trivy", "image", "--severity", "HIGH,CRITICAL", "--ignore-unfixed",
                "--exit-code", "1", image)
            run("trivy", "image", "--format", "cyclonedx", "--output",
                f"ci-artifacts/{kind}.cdx.json", image)
    # Clean up only this run's isolated containers and volumes.
    try:
        compose("up", "-d", "--no-build", "api-gateway")
        compose("run", "--rm", "--no-deps", "ci-check")
    except subprocess.CalledProcessError:
        compose("ps", "-a", check=False)
        rabbit = subprocess.run(
            ["docker", "compose", "-p", prefix, "-f", "compose.yaml", "-f",
             "compose.ci.yaml", "ps", "-a", "-q", "rabbitmq"],
            cwd=ROOT, env=env, capture_output=True, text=True,
        ).stdout.strip()
        if rabbit:
            run("docker", "inspect", "--format", "{{json .State.Health}}", rabbit, check=False)
        compose("logs", "--no-color", "--tail=120", check=False)
        raise
    finally:
        compose("down", "--volumes", "--remove-orphans", check=False)


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as exc:
        print(f"CI failed (exit {exc.returncode}): {exc.cmd}", file=sys.stderr)
        sys.exit(exc.returncode or 1)
