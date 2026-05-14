#!/usr/bin/env bash
set -euo pipefail

# Builds and deploys the current repo on the target droplet.
# Expected to run from the repository root after the code has been synced.

if [[ ! -f .env ]]; then
  echo "ERROR: Missing .env file in $(pwd)." >&2
  echo "Create the file from .env.example or mount your production environment variables." >&2
  exit 1
fi

docker compose -f docker-compose.prod.yml pull --ignore-pull-failures || true
docker compose -f docker-compose.prod.yml up -d --build --remove-orphans

docker compose -f docker-compose.prod.yml run --rm app pnpm run db:migrate:deploy
