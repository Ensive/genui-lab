#!/usr/bin/env bash
# Switch a validated release on this single-purpose host. Keep previous bundles for rollback.
set -euo pipefail
id=${1:?release SHA required}
[[ $id =~ ^[0-9a-f]{40}$ ]]
cd /srv/genui
exec 9>/run/genui-deploy.lock
flock -n 9
target="/srv/genui/releases/$id"
[[ -s $target/apps/web/dist/server.mjs && -s $target/apps/web/dist/index.html ]]
previous=$(readlink -f current || true)
select_release() {
  ln -sfn "$1" current.next || return 1
  mv -Tf current.next current || return 1
  systemctl restart genui || return 1
  for i in {1..15}; do
    if curl --max-time 2 -fs http://127.0.0.1:8080/healthz >/dev/null && curl --max-time 2 -fsS http://127.0.0.1:8080/ >/dev/null; then return 0; fi
    sleep 1
  done
  return 1
}
if ! select_release "$target"; then
  echo 'Health check failed' >&2
  if [[ -s $previous/apps/web/dist/server.mjs && $previous != "$target" ]]; then select_release "$previous"; fi
  exit 1
fi
printf 'Serving %s\n' "$id"
