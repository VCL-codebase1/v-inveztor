# Hostinger staging

The VPS host Caddy service terminates HTTPS on ports 80 and 443. The Docker stack publishes Next.js on loopback port 3040 and NestJS on loopback port 3041. It forwards `/api/v1/*` to NestJS and all other requests to Next.js. Next.js can call NestJS through Docker DNS. PostgreSQL has a private network and a persistent volume. A one-shot service applies migrations and grants the API role access before NestJS starts.

## First deployment

1. Verify the VPS SSH host key with the hosting console. Confirm Docker Engine and Compose v2, the address and configuration of the existing Caddy service, and that loopback ports 3040 and 3041 are available.
2. In the DNS zone for `vcglengineering.tech`, add an A record named `inveztor-staging` pointing to `76.13.62.161`. Verify that `inveztor-staging.vcglengineering.tech` resolves. The host Caddy configuration already serves other products. Add a separate site for this hostname and reload the existing Caddy service after validation. Restrict SSH to the deployment team through the VPS firewall or approved access path.
3. Check out the approved staging revision on the VPS. Copy `staging.env.example` to a deployment directory outside the checkout and restrict it to the deployment account. Set the staging hostname and three distinct passwords. Use URL-safe passwords for Compose interpolation, for example hex generated with `openssl rand -hex 32`. The initialization script uses these values when PostgreSQL initializes a fresh volume. Rotate existing role passwords in PostgreSQL before changing the corresponding service credentials.
4. From the repository root, validate the Compose model, build the release, and check the services. Keep the revision and deployment evidence in the API register.

```sh
docker compose --env-file /etc/inveztor/staging.env -f infrastructure/hostinger/compose.yaml config --quiet
docker compose --env-file /etc/inveztor/staging.env -f infrastructure/hostinger/compose.yaml up --build --detach --wait
docker compose --env-file /etc/inveztor/staging.env -f infrastructure/hostinger/compose.yaml ps -a
```

Install the staging `Caddyfile` site block in the host Caddy configuration. Validate the complete configuration with `caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile` before reloading.

Confirm the migration service exited with code zero and the API reports healthy. Verify HTTPS on the frontend and check that a request to `/api/v1/users/me` without a session reaches the API and returns `401`. Docker uses readiness on the private network. Caddy keeps the health routes internal.

Configure an encrypted off-VPS backup and verify a restore before staging holds data the team needs to retain. Keep the database volume and Caddy's certificate data across restarts.

The identity email worker is pending. Registration, login and refresh flags are available for controlled staging checks. Before enabling them for shared staging use, verify that the API's connection-source limiter sees the intended client addresses behind Caddy. This configuration leaves the application's existing proxy trust behavior in place.
