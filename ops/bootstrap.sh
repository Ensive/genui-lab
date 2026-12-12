#!/usr/bin/env bash
# Run as root on a dedicated, SSH-key-only Ubuntu 24.04 x64 host.
set -euo pipefail
export DEBIAN_FRONTEND=noninteractive
cloud-init status --wait || test "$?" -eq 2
apt-get update -qq
apt-get install -y -qq caddy zstd curl ca-certificates unattended-upgrades
install -d /srv/genui/releases /etc/genui
id genui >/dev/null 2>&1 || useradd --system --home-dir /srv/genui --shell /usr/sbin/nologin genui
id ollama >/dev/null 2>&1 || useradd --system --create-home --home-dir /var/lib/ollama --shell /usr/sbin/nologin ollama
work=$(mktemp -d)
cd "$work"
if [[ ! -x /opt/node/bin/node ]] || [[ $(/opt/node/bin/node -v) != v22.24.0 ]]; then
  curl -fsSL --retry 3 https://nodejs.org/dist/v22.24.0/node-v22.24.0-linux-x64.tar.xz -o node.tar.xz
  echo 'd97f6cf3dcda8aac8401ffc168b0e6b6debb387a10816752e40e4bc88de33fa2  node.tar.xz' | sha256sum -c -
  install -d /opt/node
  tar -xJf node.tar.xz --strip-components=1 -C /opt/node
  unlink node.tar.xz
fi
if [[ ! -x /opt/ollama-0.40.22/bin/ollama ]]; then
  curl -fsSL --retry 3 https://github.com/ollama/ollama/releases/download/v0.40.22/ollama-linux-amd64.tar.zst -o ollama.tar.zst
  echo '6145ff43ff5238ad5ff4ddec271f45ab87e6f068dd6be8c288b95417e78c4bc2  ollama.tar.zst' | sha256sum -c -
  install -d /opt/ollama-0.40.22
  tar --zstd -xf ollama.tar.zst -C /opt/ollama-0.40.22
  unlink ollama.tar.zst
fi
rmdir "$work"
cd /
cat > /etc/systemd/system/genui-model.service <<'UNIT'
[Unit]
Description=GenUI loopback inference
After=network.target
[Service]
User=ollama
Environment=HOME=/var/lib/ollama
Environment=OLLAMA_HOST=127.0.0.1:11434
Environment=OLLAMA_NO_CLOUD=1
Environment=OLLAMA_CONTEXT_LENGTH=2048
Environment=OLLAMA_NUM_PARALLEL=1
Environment=OLLAMA_MAX_QUEUE=2
Environment=OLLAMA_KEEP_ALIVE=10m
ExecStart=/opt/ollama-0.40.22/bin/ollama serve
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=/var/lib/ollama
MemoryMax=1200M
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now genui-model
curl -fsS --retry 8 --retry-connrefused http://127.0.0.1:11434/api/version
/opt/ollama-0.40.22/bin/ollama pull qwen2.5:0.5b >"$HOME/genui-model-install.log" 2>&1
/opt/ollama-0.40.22/bin/ollama list
if [[ ! -e /etc/genui/runtime.env ]]; then
  install -m 600 /dev/null /etc/genui/runtime.env
  cat >/etc/genui/runtime.env <<'ENV'
HOST=127.0.0.1
PORT=8080
LOCAL_MODEL_NAME=qwen2.5:0.5b
LOCAL_MODEL_URL=http://127.0.0.1:11434/v1/chat/completions
ENV
fi
printf 'PasswordAuthentication no\nPermitRootLogin prohibit-password\n' >/etc/ssh/sshd_config.d/01-genui.conf
sshd -t
systemctl reload ssh
/opt/node/bin/node --version
