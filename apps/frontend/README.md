# V-Inveztor frontend

Next.js and Tailwind CSS site for the V-Inveztor financing marketplace. The public homepage at `/` uses the original layouts and assets from the [Website Homepage design](https://www.figma.com/design/kpacqXd2XOAeK4SBB2hHHL/V-Inveztor?node-id=1-239).

## Local development

Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
cp apps/frontend/.env.example apps/frontend/.env.local
pnpm dev:frontend
```

Open [the public frontend on port 3002](http://127.0.0.1:3002). Start `pnpm dev:web` in a separate terminal for sign-in and sign-up. `ACCOUNT_WEB_ORIGIN` is the server-side origin of that app. Set it to the existing account app's HTTPS origin when the frontend is approved for deployment.

The imported portal and onboarding screens are local design previews. To review them, set `FRONTEND_DESIGN_PREVIEW=1` in the frontend's local environment and use synthetic data. These routes return 404 in production builds. The account app owns authentication and its HttpOnly sessions.

## Contract and checks

The [monorepo OpenAPI spec](../../contracts/openapi/openapi.yaml) and [contract workflow](../../docs/api/README.md) are authoritative. The public homepage is informational. Decision 023 governs which products are enabled for intake. The funding finder links to product information. The credit gauge is illustrative.

Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and the repository OpenAPI checks from the root. `pnpm build:frontend` builds this workspace on its own.
