#!/usr/bin/env bash
set -euo pipefail
set +x
umask 077

# Install a reviewed copy as /usr/local/lib/eatinghalal/activate-release.
# sudoers must restrict calls to the configured runtime directory.
runtime_directory=${1:-}
expected_commit=${2:-}
if [[ $# != 2 || ! "$runtime_directory" =~ ^/[a-zA-Z0-9_/-]+$ || ! "$expected_commit" =~ ^[0-9a-f]{40}$ ]]; then
  echo "Usage: activate-release /opt/eatinghalal <checked-commit-sha>" >&2
  exit 1
fi
runtime_directory=${runtime_directory%/}
if [[ "$(realpath -e -- "$runtime_directory")" != "$runtime_directory" ]]; then
  echo "Runtime directory must be a canonical path, not a symlink." >&2
  exit 1
fi

require_protected_directory() {
  local directory=$1 owner mode
  [[ -d "$directory" && ! -L "$directory" ]] || return 1
  owner=$(stat -c %u -- "$directory")
  mode=$(stat -c %a -- "$directory")
  [[ "$owner" == "$EUID" ]] && (( (8#$mode & 022) == 0 && (8#$mode & 005) == 005 ))
}
if ! require_protected_directory "$runtime_directory" || ! require_protected_directory "$runtime_directory/releases"; then
  echo "Runtime and release directories must belong to the activation account and disallow group/other writes." >&2
  exit 1
fi
if [[ -L "$runtime_directory/deployment.lock" || ( -e "$runtime_directory/current" && ! -L "$runtime_directory/current" ) ]]; then
  echo "Unexpected lock or current-release path; manual migration is required." >&2
  exit 1
fi
service_user=$(systemctl show eatinghalal.service --property=User --value)
if [[ -z "$service_user" || "$service_user" == root ]]; then
  echo "eatinghalal.service must run Java as an unprivileged application user." >&2
  exit 1
fi
health_attempts=${DEPLOY_HEALTH_ATTEMPTS:-30}
[[ "$health_attempts" =~ ^[1-9][0-9]*$ ]] || { echo "Invalid health-check attempt count." >&2; exit 1; }

exec 9>"$runtime_directory/deployment.lock"
flock -n 9 || { echo "Another activation is already running." >&2; exit 1; }
incoming="$runtime_directory/incoming/$expected_commit"
[[ -d "$incoming" && ! -L "$incoming" ]] || { echo "Uploaded release directory is missing or invalid." >&2; exit 1; }
for name in application.jar COMMIT SHA256SUMS; do
  [[ -s "$incoming/$name" && ! -L "$incoming/$name" && -f "$incoming/$name" ]] || {
    echo "Missing or invalid release file: $name" >&2
    exit 1
  }
done

staging=$(mktemp -d "$runtime_directory/releases/.staging.XXXXXXXX")
cleanup() {
  if [[ -n "$staging" ]]; then rm -rf -- "$staging"; fi
}
trap cleanup EXIT
# Validate a private copy, so uploaders cannot modify files during validation.
cp -- "$incoming/application.jar" "$incoming/COMMIT" "$incoming/SHA256SUMS" "$staging/"
[[ "$(cat "$staging/COMMIT")" == "$expected_commit" ]] || {
  echo "Uploaded artifact does not match the checked commit." >&2
  exit 1
}
read -r expected_digest checksum_name extra < "$staging/SHA256SUMS"
if [[ ! "$expected_digest" =~ ^[0-9a-f]{64}$ || "$checksum_name" != application.jar || -n "$extra" ]]; then
  echo "Invalid release checksum manifest." >&2
  exit 1
fi
actual_digest=$(sha256sum "$staging/application.jar")
actual_digest=${actual_digest%% *}
[[ "$actual_digest" == "$expected_digest" ]] || { echo "Release checksum mismatch." >&2; exit 1; }
signature=$(od -An -tx1 -N4 "$staging/application.jar" | tr -d ' \n')
[[ "$signature" == 504b0304 ]] || { echo "Uploaded application is not a JAR/ZIP archive." >&2; exit 1; }

release_name="$expected_commit-${actual_digest:0:12}"
release_directory="$runtime_directory/releases/$release_name"
release_created=false
if [[ -e "$release_directory" ]]; then
  require_protected_directory "$release_directory" || { echo "Existing release directory is not protected." >&2; exit 1; }
  existing_digest=$(sha256sum "$release_directory/application.jar")
  [[ "${existing_digest%% *}" == "$actual_digest" ]] || { echo "Existing release differs from uploaded artifact." >&2; exit 1; }
else
  chmod 0755 "$staging"
  chmod 0644 "$staging/application.jar" "$staging/COMMIT" "$staging/SHA256SUMS"
  mv -- "$staging" "$release_directory"
  staging=""
  release_created=true
fi

previous_release=$(readlink "$runtime_directory/current" || true)
if [[ -n "$previous_release" && ! "$previous_release" =~ ^releases/[0-9a-f]{40}-[0-9a-f]{12}$ ]]; then
  echo "Unexpected current-release pointer; manual migration is required." >&2
  exit 1
fi
retained_previous=$(readlink "$runtime_directory/previous" || true)
if [[ -n "$retained_previous" && ! "$retained_previous" =~ ^releases/[0-9a-f]{40}-[0-9a-f]{12}$ ]]; then
  echo "Unexpected previous-release pointer." >&2
  exit 1
fi
switch_release() {
  ln -sfn -- "$1" "$runtime_directory/current.next"
  mv -Tf -- "$runtime_directory/current.next" "$runtime_directory/current"
}
rollback() {
  trap - ERR HUP INT TERM
  echo "Activation failed; restoring the previous application release." >&2
  if [[ -n "$previous_release" ]]; then
    switch_release "$previous_release"
    systemctl restart eatinghalal.service || true
  else
    rm -f -- "$runtime_directory/current"
    systemctl stop eatinghalal.service || true
  fi
  if [[ "$release_created" == true ]]; then rm -rf -- "$release_directory"; fi
  exit 1
}
trap rollback ERR HUP INT TERM
switch_release "releases/$release_name"
systemctl restart eatinghalal.service

for ((attempt=1; attempt<=health_attempts; attempt++)); do
  service_pid=$(systemctl show eatinghalal.service --property=MainPID --value)
  if [[ "$service_pid" =~ ^[1-9][0-9]*$ ]] && systemctl is-active --quiet eatinghalal.service; then
    listeners=$(ss -ltnp 'sport = :8080')
    if [[ "$listeners" == *"pid=$service_pid,"* ]] && curl --fail --silent --max-time 5 http://127.0.0.1:8080/ >/dev/null; then
      trap - ERR HUP INT TERM
      if [[ -n "$previous_release" && "$previous_release" != "releases/$release_name" ]]; then
        ln -sfn -- "$previous_release" "$runtime_directory/previous"
        retained_previous="$previous_release"
      fi
      # Keep the successful release and its immediate predecessor only.
      for directory in "$runtime_directory"/releases/*; do
        name=${directory##*/}
        if [[ -d "$directory" && ! -L "$directory" && "$name" =~ ^[0-9a-f]{40}-[0-9a-f]{12}$ && "$name" != "$release_name" && "releases/$name" != "$retained_previous" ]]; then
          rm -rf -- "$directory"
        fi
      done
      rm -rf -- "$incoming"
      printf 'Deployment healthy: %s\n' "$expected_commit"
      exit 0
    fi
  fi
  sleep 2
done
echo "The service did not own port 8080 and return a successful HTTP response." >&2
false
