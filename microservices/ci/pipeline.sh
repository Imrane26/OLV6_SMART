#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

compose() {
  docker compose -p "$CI_IMAGE_PREFIX" -f compose.yaml -f compose.ci.yaml "$@"
}

case "${1:-verify}" in
  verify)
    export CI_IMAGE_PREFIX="${CI_IMAGE_PREFIX:-olv6-ci-$(date +%s)-$$}"
    python3 ci/verify.py
    ;;
  publish)
    python3 ci/publish.py
    ;;
  *) echo "Usage: bash ci/pipeline.sh [verify|publish]" >&2; exit 2 ;;
esac
