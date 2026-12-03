#!/bin/sh
set -eu

repository_directory=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$repository_directory"

if [ -f .env ]; then
  set -a
  . ./.env
  set +a
fi

if [ -z "${ADMIN_USERNAME:-}" ]; then
  if [ ! -t 0 ]; then
    echo "ADMIN_USERNAME is required when standard input is not interactive." >&2
    exit 1
  fi
  printf "Admin username: "
  IFS= read -r ADMIN_USERNAME
fi

if [ -z "${ADMIN_PASSWORD:-}" ]; then
  if [ ! -t 0 ]; then
    echo "ADMIN_PASSWORD is required when standard input is not interactive." >&2
    exit 1
  fi
  printf "Admin password: "
  trap 'stty echo 2>/dev/null || true' EXIT HUP INT TERM
  stty -echo
  IFS= read -r ADMIN_PASSWORD
  stty echo
  trap - EXIT HUP INT TERM
  printf '\n'
fi

export EATINGHALAL_PROVISION_ADMIN_ENABLED=true
export EATINGHALAL_PROVISION_ADMIN_USERNAME="$ADMIN_USERNAME"
export EATINGHALAL_PROVISION_ADMIN_PASSWORD="$ADMIN_PASSWORD"
export SERVER_PORT=0

if [ -n "${BACKEND_JAR:-}" ]; then
  if [ ! -f "$BACKEND_JAR" ]; then
    echo "BACKEND_JAR does not point to a file: $BACKEND_JAR" >&2
    exit 1
  fi
  java -jar "$BACKEND_JAR"
else
  cd backend
  ./mvnw -q -DskipTests spring-boot:run
fi

unset ADMIN_PASSWORD EATINGHALAL_PROVISION_ADMIN_PASSWORD
