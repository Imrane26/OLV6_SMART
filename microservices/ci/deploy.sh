#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${DEPLOY_PROJECT:?Set the target Compose project name}"
: "${IMAGE_NAMESPACE:?Set the registry namespace}"
: "${RELEASE_TAG:?Set the validated commit tag}"
if [[ ! "$DEPLOY_PROJECT" =~ ^[a-z0-9][a-z0-9_-]*$ || "$DEPLOY_PROJECT" == olv6-ci-* ]]; then
  echo "Invalid deployment project name" >&2
  exit 2
fi
if [[ ! "$RELEASE_TAG" =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,127}$ ]]; then
  echo "Invalid release tag" >&2
  exit 2
fi
docker compose -p "$DEPLOY_PROJECT" -f compose.yaml -f compose.release.yaml config --quiet
docker compose -p "$DEPLOY_PROJECT" -f compose.yaml -f compose.release.yaml up -d --no-build
docker compose -p "$DEPLOY_PROJECT" -f compose.yaml -f compose.release.yaml ps
SERVICE_HOST=localhost python3 ci/wait_ready.py
