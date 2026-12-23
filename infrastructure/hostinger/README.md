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

## Promote from GitHub Actions

Open a promotion PR from `dev` into `staging`. The branch requires code-owner approval and all four CI checks. Once the merge reaches `staging`, push CI reruns the four checks and automatically deploys that exact revision if all four pass. GitHub records the revision in its staging deployment history.

If deployment fails after the required checks pass, rerun the failed jobs or have `micha-tech` run **Promote to staging** with `staging` selected. Manual dispatch retries that branch revision. The VPS checks the branch tip before building, and the workflow verifies the frontend and protected API over HTTPS afterward.

## Activate the staging branch

1. Create the protected `staging` branch at the verified live deployment revision. Review and merge the promotion workflow changes into `dev`.
2. On the VPS, replace the root-owned deployment script with the reviewed version from `dev`. The new script accepts the current tip of `staging`.
3. Change the GitHub `staging` environment branch policy from `dev` to `staging`. Preserve the existing environment secrets and VPS SSH restriction.
4. Open and merge the first `dev` → `staging` promotion PR after review. Check push CI and the resulting staging deployment before opening a `staging` → `main` release PR.

### Connect the VPS once

A VPS administrator installs the reviewed Compose file, bootstrap script, and both deployment scripts as root-owned files. The server uses the existing `/etc/inveztor/staging.env` and the existing host Caddy site.

```sh
install -d -m 0755 /etc/inveztor/staging-stack
install -m 0644 infrastructure/hostinger/compose.yaml /etc/inveztor/staging-stack/compose.yaml
install -m 0755 infrastructure/hostinger/postgres-init.sh /etc/inveztor/staging-stack/postgres-init.sh
install -m 0755 infrastructure/hostinger/scripts/deploy-staging.sh /usr/local/sbin/inveztor-deploy-staging
install -m 0755 infrastructure/hostinger/scripts/staging-ssh.sh /usr/local/sbin/inveztor-staging-ssh
```

- Create a dedicated `inveztor-deploy` SSH account with a locked password and no Docker group membership. Generate a dedicated staging SSH key. In that account's authorized keys file, prefix its public key with `restrict,command="/usr/local/sbin/inveztor-staging-ssh"`. Keep a regular shell for OpenSSH to invoke the forced command.
- Use `visudo` to grant that account only `inveztor-deploy ALL=(root) NOPASSWD: /usr/local/sbin/inveztor-deploy-staging *`. The script rejects extra arguments and validates that the commit is the current `staging` tip. Retain root ownership and write permissions on the script, the static Compose file, and the environment file.
- A GitHub repository administrator adds `STAGING_SSH_PRIVATE_KEY` and `STAGING_SSH_KNOWN_HOSTS` to the **staging** environment. Verify the VPS host key through the Hostinger console before recording the known-hosts entry. Use a separate SSH key and trust record for any production workflow.

### Deploy and recover

The VPS exports the requested commit, builds SHA-tagged web, API, and migration images, applies migrations and starts the containers. The root-owned Compose file on the VPS defines the services and host ports. Changes to that file or the Caddy configuration go through an explicit host update. This workflow checks infrastructure health and the protected profile endpoint. Run the Sprint 1 browser and email acceptance tests separately until staging has test accounts and a mail delivery worker.

### Switch an existing staging host to the frontend workspace

The staging web service uses `apps/frontend/Dockerfile` while keeping the existing service name, loopback port and Caddy route. Promote a reviewed staging revision that contains the frontend Dockerfile and the Compose update.

A VPS administrator must install that revision’s `infrastructure/hostinger/compose.yaml` into `/etc/inveztor/staging-stack/compose.yaml` before the new staging deployment job runs, or rerun the deployment job after installing it. From a checkout of the reviewed candidate, validate and install it as root.

```bash
STAGING_SOURCE="$PWD" docker compose --env-file /etc/inveztor/staging.env \
  -f infrastructure/hostinger/compose.yaml config --quiet
install -m 0644 infrastructure/hostinger/compose.yaml /etc/inveztor/staging-stack/compose.yaml
```

The deployment builds the new image before replacing the web container. Existing Caddy routing, database volume, and staging runtime flags continue to apply. The HTTPS smoke check verifies the new landing page, sign-in page and a static asset alongside the protected API.

A failed image build leaves the running containers in place. If startup fails after a migration, review the workflow and VPS logs and check database compatibility before promoting a reviewed revert from `dev` into `staging`. Use forward-compatible migrations so the prior application image can be restored with the current database schema.
