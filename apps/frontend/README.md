# V-Inveztor frontend

Next.js and Tailwind CSS site for the V-Inveztor financing marketplace. The public homepage at `/` uses the original layouts and assets from the [Website Homepage design](https://www.figma.com/design/kpacqXd2XOAeK4SBB2hHHL/V-Inveztor?node-id=1-239).

## Local development

Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
cp apps/frontend/.env.example apps/frontend/.env.local
pnpm dev:frontend
```

Open [the public frontend on port 3002](http://127.0.0.1:3002). Start `pnpm dev:web` in a separate terminal for profile and recovery. Start the NestJS API with `pnpm dev:api` and point the server-only `API_BASE_URL` in both apps to its `/api/v1` base. Use the same loopback hostname for both web apps so the host-only session cookies work across ports.

The frontend submits sign-up and email sign-in to the API on the server and sends successful users to the existing profile. When the apps are deployed, the ingress must serve the existing profile and recovery routes on the same public hostname as sign-in. A different hostname cannot read those session cookies.

Open `/verify-email` to paste an existing single-use verification token. The page submits the token from the server without adding it to the URL or changing the current session. Use **Request a new verification email** to submit a resend request. Accepted requests show the same **Request received.** message for every account state. Local fixtures can supply tokens for verification tests.

The imported portal and onboarding screens are local design previews. To review them, set `FRONTEND_DESIGN_PREVIEW=1` in the frontend's local environment and use synthetic data. These routes return 404 in production builds. The frontend auth forms and the existing account app use the same HttpOnly session cookie format.

## Contract and checks

The [monorepo OpenAPI spec](../../contracts/openapi/openapi.yaml) and [contract workflow](../../docs/api/README.md) are authoritative. The public homepage is informational. Decision 023 governs which products are enabled for intake. The funding finder links to product information. The credit gauge is illustrative.

Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and the repository OpenAPI checks from the root. `pnpm build:frontend` builds this workspace on its own.
