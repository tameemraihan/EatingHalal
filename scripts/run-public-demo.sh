#!/bin/sh
set -eu

ROOT_DIRECTORY=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
FRONTEND_DIRECTORY="$ROOT_DIRECTORY/frontend"
BACKEND_DIRECTORY="$ROOT_DIRECTORY/backend"
STATIC_DIRECTORY="$BACKEND_DIRECTORY/src/main/resources/static"
ENVIRONMENT_FILE="$ROOT_DIRECTORY/.env"

compose() {
  if docker info >/dev/null 2>&1; then
    if docker compose version >/dev/null 2>&1; then
      docker compose "$@"
      return
    elif docker-compose version >/dev/null 2>&1; then
      docker-compose "$@"
      return
    fi
  elif sudo docker info >/dev/null 2>&1; then
    if sudo docker compose version >/dev/null 2>&1; then
      sudo docker compose "$@"
      return
    elif sudo docker-compose version >/dev/null 2>&1; then
      sudo docker-compose "$@"
      return
    fi
  fi

  echo "Docker Compose is required to start PostgreSQL." >&2
  exit 1
}

if [ ! -f "$ENVIRONMENT_FILE" ]; then
  echo "Missing $ENVIRONMENT_FILE. Create it with DATABASE_PASSWORD before running this script." >&2
  exit 1
fi

cd "$ROOT_DIRECTORY"
compose up -d database

attempt=1
until compose exec -T database pg_isready -U eatinghalal >/dev/null 2>&1; do
  if [ "$attempt" -ge 30 ]; then
    echo "PostgreSQL did not become ready within 30 seconds." >&2
    exit 1
  fi
  attempt=$((attempt + 1))
  sleep 1
done

npm --prefix "$FRONTEND_DIRECTORY" ci
npm --prefix "$FRONTEND_DIRECTORY" run build
rm -rf "$STATIC_DIRECTORY"
mkdir -p "$STATIC_DIRECTORY"
cp -R "$FRONTEND_DIRECTORY/dist/." "$STATIC_DIRECTORY/"

cd "$BACKEND_DIRECTORY"
./mvnw -DskipTests package

JAR_FILE=$(find target -maxdepth 1 -type f -name '*.jar' ! -name '*.jar.original' | head -n 1)
if [ -z "$JAR_FILE" ]; then
  echo "Spring Boot JAR was not created." >&2
  exit 1
fi

set -a
. "$ENVIRONMENT_FILE"
set +a

exec java \
  -Xms"${JAVA_INITIAL_MEMORY:-128m}" \
  -Xmx"${JAVA_MAXIMUM_MEMORY:-384m}" \
  -jar "$JAR_FILE" \
  --server.address=127.0.0.1 \
  --spring.profiles.active=demo
