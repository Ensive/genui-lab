#!/usr/bin/env bash
# No changes to the operator's SSH configuration are required.
set -euo pipefail
key=${GENUI_SSH_KEY:-$HOME/.ssh/genui_lab_prod}
exec ssh -i "$key" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes \
  -o UserKnownHostsFile="$key.known_hosts" -o ConnectTimeout=10 "root@${GENUI_HOST:-104.248.174.69}" "$@"
