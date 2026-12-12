#!/usr/bin/env bash
# Called from the extracted ops directory on the dedicated host.
set -euo pipefail
install -m 755 activate.sh /usr/local/sbin/genui-activate
install -m 644 genui.service /etc/systemd/system/genui.service
systemctl daemon-reload
systemctl enable genui
install -d -o caddy -g caddy /var/log/caddy
caddy validate --config Caddyfile --adapter caddyfile
install -m 644 Caddyfile /etc/caddy/Caddyfile
systemctl reload caddy
