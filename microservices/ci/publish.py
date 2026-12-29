"""Publish the images validated by CI. Registry credentials are optional."""
from contextlib import nullcontext
import os
import re
import subprocess
import tempfile


def main():
    env = os.environ.copy()
    prefix = env.get("CI_IMAGE_PREFIX", "")
    namespace = env.get("IMAGE_NAMESPACE", "")
    tag = env.get("RELEASE_TAG", "")
    if not re.fullmatch(r"olv6-ci-[a-z0-9_-]+", prefix):
        raise SystemExit("Set CI_IMAGE_PREFIX to the prefix used during verification")
    if not re.fullmatch(r"[a-z0-9][a-z0-9.:-]*/[a-z0-9][a-z0-9_./-]*", namespace):
        raise SystemExit("Set IMAGE_NAMESPACE to a registry namespace")
    if not re.fullmatch(r"[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,127}", tag):
        raise SystemExit("Set RELEASE_TAG to a valid image tag")
    credentials = bool(env.get("REGISTRY_USER") and env.get("REGISTRY_PASSWORD"))
    if bool(env.get("REGISTRY_USER")) != bool(env.get("REGISTRY_PASSWORD")):
        raise SystemExit("Both registry credentials are required")
    with (tempfile.TemporaryDirectory() if credentials else nullcontext()) as config:
        if credentials:
            env["DOCKER_CONFIG"] = config
            subprocess.run(["docker", "login", namespace.split("/")[0], "-u",
                            env["REGISTRY_USER"], "--password-stdin"],
                           input=env["REGISTRY_PASSWORD"], text=True, env=env, check=True)
        env.pop("REGISTRY_PASSWORD", None)
        env.pop("REGISTRY_USER", None)
        for kind in ("java", "worker", "mesh"):
            source = f"{prefix}-{kind}:local"
            target = f"{namespace}/{kind}:{tag}"
            subprocess.run(["docker", "tag", source, target], env=env, check=True)
            subprocess.run(["docker", "push", target], env=env, check=True)


if __name__ == "__main__":
    main()
