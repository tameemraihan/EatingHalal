#!/bin/sh
set -eu

repository_directory=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$repository_directory"

if [ -f .env ]; then
  set -a
  . ./.env
  set +a
fi

if [ -z "${DATABASE_PASSWORD:-}" ]; then
  echo "DATABASE_PASSWORD is required in the environment or ignored .env file." >&2
  exit 1
fi

docker compose up -d database
export CUCUMBER_PERSISTENT_DATABASE_URL="${CUCUMBER_PERSISTENT_DATABASE_URL:-jdbc:postgresql://127.0.0.1:5432/eatinghalal}"
export CUCUMBER_PERSISTENT_DATABASE_USER="${CUCUMBER_PERSISTENT_DATABASE_USER:-eatinghalal}"
export CUCUMBER_PERSISTENT_DATABASE_PASSWORD="$DATABASE_PASSWORD"

cd backend
./mvnw -Dtest=PersistentDatabaseCucumberIT test
