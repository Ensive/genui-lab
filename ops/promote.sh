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
bundle=$(shasum -a 256 release.tar.gz | cut -d ' ' -f1)
bash "$ops/ssh.sh" "set -eu
cd /srv/genui/releases
if test -e '$sha'; then
  test -f '$sha/.bundle-sha256' && test \"\$(cat '$sha/.bundle-sha256')\" = '$bundle' || { echo 'Existing release has a different or unknown checksum' >&2; exit 1; }
  cat >/dev/null
else
  stage=\$(mktemp -d .incoming.XXXXXXXX)
  tar -xzf - -C \"\$stage\"
  echo '$bundle' > \"\$stage/.bundle-sha256\"
  chmod 755 \"\$stage\"
  mv -T \"\$stage\" '$sha'
fi
/usr/local/sbin/genui-activate $sha" < release.tar.gz
curl -fsS https://genui.ensive.dev/healthz
