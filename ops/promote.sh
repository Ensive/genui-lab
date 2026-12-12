#!/usr/bin/env bash
# Run from a reviewed checkout on the authorized management machine.
set -euo pipefail
ops=$(cd "$(dirname "$0")" && pwd)
repo=Ensive/genui-lab
run=${1:?pass successful GitHub Actions run ID}
[[ $run =~ ^[0-9]+$ ]]
sha=$(gh run view "$run" -R "$repo" --json conclusion,headBranch,headSha,event,workflowName --jq 'select(.conclusion=="success" and .headBranch=="main" and .event=="push" and .workflowName=="CI") | .headSha')
[[ $sha =~ ^[a-f0-9]{40}$ ]] || { echo "Expected a successful main push CI run." >&2; exit 1; }
scratch=$(mktemp -d)
gh run download "$run" -R "$repo" -n "genui-$sha" -D "$scratch"
cd "$scratch"
shasum -c release.sha256
bash "$ops/ssh.sh" "install -d /srv/genui/releases/$sha && tar -xzf - -C /srv/genui/releases/$sha && /usr/local/sbin/genui-activate $sha" < release.tar.gz
curl -fsS https://genui.ensive.dev/healthz
