#!/usr/bin/env bash
# Run once on the server to create the group and its admin:
#   sudo /opt/shelf-story/current/seed-admin.sh "Family & Friends" you@example.com "Your Name" "a-strong-password"
set -euo pipefail
cd "$(dirname "$0")"
docker compose -f docker-compose.prod.yml --env-file .env run --rm auth node apps/auth/dist/seed-admin.js "$@"
