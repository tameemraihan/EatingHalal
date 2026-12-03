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
if ! docker compose exec -T database psql -U eatinghalal -d postgres -tAc \
  "select 1 from pg_database where datname = 'eatinghalal_test'" | grep -q 1; then
  docker compose exec -T database createdb -U eatinghalal eatinghalal_test
fi

export CUCUMBER_ALLOW_RESET=true
export CUCUMBER_RESET_DATABASE_URL="jdbc:postgresql://127.0.0.1:5432/eatinghalal_test"
export CUCUMBER_RESET_DATABASE_USER=eatinghalal
export CUCUMBER_RESET_DATABASE_PASSWORD="$DATABASE_PASSWORD"

cd backend
./mvnw -Dtest=CucumberTest test
