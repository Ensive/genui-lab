# Operating GenUI Lab

[Production](https://genui.ensive.dev) runs on a dedicated DigitalOcean Ubuntu 24.04 x64 Droplet in London. Vercel manages DNS. The explicit genui A record points at the Droplet and takes precedence over the domain wildcard. The public GitHub repository remains [Ensive/genui-lab](https://github.com/Ensive/genui-lab).

```mermaid
flowchart LR
  DNS[Vercel DNS] -->|genui A| Edge
  Browser -->|HTTPS| Edge[Caddy]
  Edge -->|loopback 8080| Server[Node server]
  Server --> UI[React build and offline fixtures]
  Server -->|stream| Agent[AG-UI endpoint]
  Agent -->|loopback 11434| Model[Ollama Qwen 2.5 0.5B]
  Agent -. optional .-> Provider[OpenRouter]
  CI[GitHub Actions] -->|tested archive| Operator[Authorized workstation]
  Operator -->|pinned SSH| Server
```

## Proxy verification

The Node server ships its HTML content security policy with each release. The MCP blob frame inherits this policy, so the script pin must match the bundled resource after an upgrade or rollback. Caddy [supplies a default header](https://caddyserver.com/docs/caddyfile/directives/header) for older releases only. Keep the legacy pin unchanged when updating the resource. The proxy excludes the model endpoint from compression and uses [automatic SSE flushing](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy#streaming) so disconnects can cancel upstream work.

Before changing Caddy, run this check in the repository root on a machine with Caddy and Python 3. It starts a temporary loopback proxy with its own storage and admin disabled. It verifies both policies, prompt delivery of a small event and upstream cancellation. It leaves the running proxy alone.

```bash
python3 ops/check-proxy.py ops/Caddyfile
```

On the dedicated host, validate a staged configuration with `caddy validate --config Caddyfile --adapter caddyfile` before installing it at `/etc/caddy/Caddyfile` and running `systemctl reload caddy`. Apply the fallback before promoting the first release with a bundled CSP. Use the public release test to confirm exactly one policy and a working sandbox.

## Inventory and limits

| Resource | Configuration |
| --- | --- |
| Droplet | `genui-lab-prod`, ID `629289412`, `lon1`, `s-1vcpu-2gb`, 104.248.174.69 |
| Cloud firewall | `genui-lab-prod`, ID `fd6dbde0-5f92-446b-b8af-7a6360848fe8`, attached by dedicated tag |
| Ingress | Public TCP 80/443, SSH restricted to the management IPv4 /32. App, model and Caddy admin API bind to loopback |
| TLS | Caddy automatic issuance, renewal and HTTP redirect for the single hostname |
| Runtime | Node 22.24.0, Ollama 0.40.22, `qwen2.5:0.5b` model ID prefix `a8b0c5157701`. Recheck the tag digest when rebuilding |
| Data | Reproducible fixtures, browser theme preference, ephemeral runs and optional local replay files. No database or migrations |
| Budget | $12/month for one continuously running host at the provisioned rate, before tax and possible transfer overages. Existing domain renewal is separate. No per-token provider billing in this configuration |

This is a single-host lab. A reboot or deployment may briefly interrupt requests. Model inference is CPU-bound and limited to one concurrent generation. Keep the fixture path as default. Rebuild a failed host from the repository and retained artifacts. No persistent user records require restore. Add redundancy only when operational demand justifies it.

## Releases

A main push runs CI, verifies deterministic evals, builds the browser and bundled server, runs Playwright against the built service and uploads a 14-day release archive with a checksum. SSH stays outside GitHub. From a trusted workstation with `gh` access, the management key and the pinned SSH host key, run the commands below. Replace the numeric run ID with the chosen successful main push.

```bash
gh run list -R Ensive/genui-lab --workflow ci.yml --branch main --event push
bash ops/promote.sh RUN_ID
curl -fsS https://genui.ensive.dev/healthz
gh workflow run ci.yml -R Ensive/genui-lab --ref main
GENUI_BASE_URL=https://genui.ensive.dev GENUI_LIVE=1 pnpm test:e2e
```

The script verifies the workflow, branch, event, conclusion and checksum. It stages a new directory and refuses to overwrite an existing SHA with a different or unknown checksum. The main-branch workflow dispatch runs the full browser suite against the public domain including inference. The host atomically swaps the current symlink and restarts the unprivileged service. A failed local readiness check attempts to restore the previous release. Public TLS, streaming, browser and header checks remain separate. For a manual rollback choose a previously verified full SHA from the release directory.

```bash
bash ops/ssh.sh 'readlink -f /srv/genui/current'
bash ops/ssh.sh 'ls -1 /srv/genui/releases'
bash ops/ssh.sh '/usr/local/sbin/genui-activate PREVIOUS_FULL_SHA'
curl -fsS https://genui.ensive.dev/healthz
```

Releases are retained on the host. Review disk usage and archive old builds before pruning. Keep a working previous version. The first deployment has no prior service to restore.

## Host configuration

The management wrapper uses `~/.ssh/genui_lab_prod` and the matching `.known_hosts` file. Override with `GENUI_SSH_KEY` and `GENUI_HOST` when rebuilding. Obtain and verify the host fingerprint from the DigitalOcean console before trusting a replacement. If your public address changes, replace the SSH /32 in the dedicated firewall using DigitalOcean's control plane. Keep other firewall rules and unrelated resources unchanged.

`/etc/genui/runtime.env` is root-owned mode 0600. Set `HOST=127.0.0.1`, `PORT=8080`, `LOCAL_MODEL_NAME=qwen2.5:0.5b` and `LOCAL_MODEL_URL=http://127.0.0.1:11434/v1/chat/completions`. For OpenRouter remove both local model settings and provision `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` server-side. Set a provider spending cap before enabling a paid public endpoint. Never put secrets in Vite variables, scripts or DNS. Restart `genui` after environment changes. No provider settings are required for fixture-only service.

## Inspect and recover

```bash
doctl compute droplet get 629289412
doctl compute firewall get fd6dbde0-5f92-446b-b8af-7a6360848fe8
vercel dns ls ensive.dev
dig +short genui.ensive.dev A
bash ops/ssh.sh 'systemctl is-active genui genui-model caddy do-agent'
bash ops/ssh.sh 'journalctl -u genui -u genui-model -u caddy --since "15 minutes ago" --no-pager -n 60'
bash ops/ssh.sh 'tail -20 /var/log/caddy/genui-access.log'
bash ops/ssh.sh 'df -h /; free -h'
bash ops/ssh.sh 'curl -fsS http://127.0.0.1:11434/api/tags'
```

Review DigitalOcean CPU, memory, disk and transfer graphs, Caddy status codes and systemd failures. Access logs rotate at 10 MiB with three retained files. Treat client addresses as sensitive. The health endpoint establishes application liveness. A live test additionally checks model availability. For a 502, check `genui`, its current symlink and port 8080. For a stalled stream check the model service, free memory and proxy flushing. For certificate errors compare the authoritative A record, CAA and public reachability on 80/443. Use `bash ops/ssh.sh 'systemctl restart genui'` after a configuration repair. The model can be restarted independently with `systemctl restart genui-model` on the host.

## Reprovisioning

Inspect existing resources first. These commands illustrate creation on an empty account or an explicitly approved replacement. Reuse an existing tag, key and firewall if present. Set `ADMIN_IPV4` to the operator's public IPv4 and `KEY_ID` to the uploaded public key ID.

```bash
doctl compute droplet list
doctl compute firewall list
doctl compute ssh-key list
doctl compute tag create genui-lab-prod
doctl compute firewall create --name genui-lab-prod --tag-names genui-lab-prod --inbound-rules "protocol:tcp,ports:22,address:$ADMIN_IPV4/32 protocol:tcp,ports:80,address:0.0.0.0/0 protocol:tcp,ports:443,address:0.0.0.0/0" --outbound-rules "protocol:tcp,ports:all,address:0.0.0.0/0 protocol:udp,ports:all,address:0.0.0.0/0 protocol:icmp,address:0.0.0.0/0"
doctl compute droplet create genui-lab-prod --region lon1 --size s-1vcpu-2gb --image ubuntu-24-04-x64 --ssh-keys "$KEY_ID" --tag-names genui-lab-prod --enable-monitoring --wait
bash ops/ssh.sh 'bash -s' < ops/bootstrap.sh
tar -cf - -C ops Caddyfile genui.service activate.sh install-services.sh | bash ops/ssh.sh 'install -d /srv/genui/ops && tar -xf - -C /srv/genui/ops && cd /srv/genui/ops && bash install-services.sh'
```

Promote the reviewed bundle, verify loopback health, then point only the `genui` A record to the new host. On first setup use `vercel dns add ensive.dev genui A "$GENUI_HOST"` only if no explicit record exists. On replacement update that record and retain the prior address until public validation succeeds. Leave the wildcard and other subdomains alone. A first installation can verify public health only after DNS and certificate issuance finish.
