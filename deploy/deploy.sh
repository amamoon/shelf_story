#!/usr/bin/env bash
# Runs on the server (as root) with the deploy files from the image in ./ next to it.
#   deploy.sh <image-uri>
# Reads secrets from SSM Parameter Store, writes .env, then (re)starts everything.
set -euo pipefail

IMAGE="$1"
HERE="$(cd "$(dirname "$0")" && pwd)"
REGION="$(cat /etc/shelf-story/region)"
PREFIX="/shelf-story"

param() {
  aws ssm get-parameter --region "$REGION" --name "$PREFIX/$1" --with-decryption --query Parameter.Value --output text
}

SITE_ADDRESS="$(param site_address)"
POSTGRES_PASSWORD="$(param postgres_password)"
JWT_SECRET="$(param jwt_secret)"
APP_TIME_ZONE="$(param app_time_zone)"

umask 077
cat > "$HERE/.env" <<ENV
IMAGE=$IMAGE
SITE_ADDRESS=$SITE_ADDRESS
POSTGRES_PASSWORD=$POSTGRES_PASSWORD
NODE_ENV=production
DATABASE_URL=postgres://shelf:$POSTGRES_PASSWORD@postgres:5432/shelf_story
JWT_SECRET=$JWT_SECRET
JWT_EXPIRES_IN=7d
APP_TIME_ZONE=$APP_TIME_ZONE
WEB_ORIGIN=https://$SITE_ADDRESS
GATEWAY_PORT=3000
AUTH_SERVICE_PORT=4001
BOOKS_SERVICE_PORT=4002
LOANS_SERVICE_PORT=4003
ENV

cd "$HERE"
docker compose -f docker-compose.prod.yml --env-file .env up -d --remove-orphans
docker image prune -f >/dev/null
docker compose -f docker-compose.prod.yml ps
