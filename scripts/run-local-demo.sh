#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ -f .env ]; then
  set -a
  . ./.env
  set +a
fi
if [ -z "${OPENAI_API_KEY:-}" ]; then
  echo "OPENAI_API_KEY is required. Set it in the environment or the ignored .env file." >&2
  exit 1
fi
npm --prefix frontend ci
npm --prefix frontend run build
mkdir -p backend/src/main/resources/static
cp -R frontend/dist/. backend/src/main/resources/static/
cd backend
./mvnw test-compile exec:java -Dexec.mainClass=com.eatinghalal.LocalDemoLauncher -Dexec.classpathScope=test
