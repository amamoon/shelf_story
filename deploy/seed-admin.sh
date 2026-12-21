#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
docker compose -f docker-compose.prod.yml --env-file .env run --rm auth node apps/auth/dist/seed-admin.js "$@"
