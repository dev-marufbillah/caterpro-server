# Oracle Cloud Always Free staging runbook

**Status:** preparation only. No Oracle resources have been created. Do not switch the tenancy to Pay As You Go, create paid resources, or accept a paid upgrade. If the console requires a payment method or a paid resource at any stage, stop and ask the owner before continuing.

## Existing API readiness

The existing Express app already listens on `0.0.0.0` and `process.env.PORT` (default `5000`). `/api/health/live` is a liveness check; `/api/health` reports database and auth readiness. Production startup requires `MONGODB_URI`, a 32-character `BETTER_AUTH_SECRET`, and HTTPS values for `BETTER_AUTH_URL`, `SERVER_URL`, and `CLIENT_URL`. Keep `DB_NAME=caterpro` and `SSLCOMMERZ_IS_LIVE=false`.

No application-code changes are needed just to run the API on a VM. Do not run the existing `render.yaml` for this deployment: it is for Render and specifies `plan: starter` (not the Oracle free-only route). It is intentionally left unchanged.

## Free-only guardrails

1. Use only an Oracle resource explicitly labelled **Always Free-eligible** and keep total Ampere A1 allocation within the current Always Free allowance (up to 2 OCPUs and 12 GB RAM). Oracle's Always Free compute is limited to the tenancy's home region; capacity can be temporarily unavailable.
2. Do not upgrade to Pay As You Go. Do not create a paid shape, NAT gateway, load balancer, paid volume, or any other resource without first getting the owner's explicit approval. If the console asks to enable billing or add a payment method, stop and ask first.
3. Oracle may reclaim Always Free compute it classifies as idle. Treat this as a staging/assignment host, not a production uptime guarantee. Keep the source and database outside the VM.

## Deployment outline (after the owner provisions an eligible VM)

1. Record the VM's public IPv4 address. Do not invent an API hostname. If the VM is recreated and its address changes, update the Atlas allowlist, API URLs, TLS certificate and Vercel variables before using it.
2. Restrict the Oracle network security list/NSG and OS firewall: allow SSH only from the administrator's current IP; allow inbound TCP 80/443 for HTTP-01 certificate renewal and HTTPS; do not expose port 5000 publicly. Keep Node bound behind the local reverse proxy.
3. In MongoDB Atlas Network Access, add only the VM's observed outbound IPv4 as a `/32` entry. Never use `0.0.0.0/0` for this deployment. Keep the application database user limited to the `caterpro` database and use TLS in the MongoDB connection string.
4. Install a supported Node.js LTS, Nginx, and Certbot (or another maintained ACME client). Since there is no custom API domain in the project, use an IP-address TLS certificate only if the chosen ACME client supports the short-lived IP certificate profile and can renew it automatically. Test renewal before production-like use. If that automation cannot be verified, stop rather than serve the browser API over plaintext HTTP.
5. Clone the existing `dev-marufbillah/caterpro-server` repository on the VM and install dependencies with `npm ci`. Keep the application in a non-root service account and run it with systemd. Configure Nginx to proxy HTTPS traffic to the local Express port and preserve the host, forwarded protocol, and client headers.
6. Store runtime settings outside Git in a root-owned file such as `/etc/caterpro/caterpro.env`; set owner `root:root` and mode `0600`, then load it using the systemd `EnvironmentFile` directive. Never put secrets in a GitHub workflow, repository file, command-line history, or chat. Do not copy the old exposed MongoDB password.
7. Set these values only after the VM address and HTTPS certificate are verified:
   - `NODE_ENV=production`
   - `DB_NAME=caterpro`
   - `PORT=5000`
   - `MONGODB_URI` (new rotated Atlas credential; enter directly on the VM)
   - `BETTER_AUTH_SECRET` (generate locally on the VM; at least 32 characters)
   - `BETTER_AUTH_URL=https://<verified-vm-ip>`
   - `SERVER_URL=https://<verified-vm-ip>`
   - `CLIENT_URL=https://caterpro-client-five.vercel.app`
   - `SSLCOMMERZ_IS_LIVE=false`
   Optional OAuth, SMTP, Gemini, and payment-provider credentials remain unset unless the owner configures them in a secure provider console. Do not seed an admin account until the owner sets private seed credentials directly on the VM.
8. Start/restart the systemd service. Check `https://<verified-vm-ip>/api/health/live` for liveness and `/api/health` for `database: connected` and `authentication: ready`. A 200 liveness response alone does not prove Atlas connectivity.
9. Only after both API health checks succeed, configure Vercel `NEXT_PUBLIC_API_URL=https://<verified-vm-ip>/api` and `NEXT_PUBLIC_AUTH_URL=https://<verified-vm-ip>` for the intended environments. Replace the placeholder with the verified literal IP URL, with no angle brackets. Set the exact client origin in the API's `CLIENT_URL`. Redeploy and test the live flow.

## Remaining manual prerequisites

- The owner must provision an Always Free-eligible VM in Oracle Cloud. Follow the free-only guardrails above; stop if Oracle requests a payment method, billing upgrade, or paid resource.
- The owner must add the VM's exact IPv4 `/32` to the Atlas access list after the VM exists.
- IP certificate issuance and automatic renewal, database connectivity, and all API flows are unverified until performed on the provisioned VM.
- No API URL is known yet. Do not add a guessed API origin to Vercel.
