# V-Inveztor frontend

Next.js and Tailwind CSS site for the V-Inveztor financing marketplace. The public homepage at `/` uses the original layouts and assets from the [Website Homepage design](https://www.figma.com/design/kpacqXd2XOAeK4SBB2hHHL/V-Inveztor?node-id=1-239).

## Local development

Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
cp apps/frontend/.env.example apps/frontend/.env.local
pnpm dev:frontend
```

Open [the public frontend on port 3002](http://127.0.0.1:3002). Start the NestJS API with `pnpm dev:api` and set the frontend’s server-only `API_BASE_URL` to the API’s `/api/v1` base.

The frontend serves account access, recovery, profile, sessions, organizations, verification and credit assessments on the same origin. The account routes share the tested implementation in `packages/account` with `apps/web`.

Open `/verify-email` to paste an existing single-use verification token. The page submits the token from the server without adding it to the URL or changing the current session. Use **Request a new verification email** to submit a resend request. Accepted requests show the same **Request received.** message for every account state. Local fixtures can supply tokens for verification tests.

The imported portal and onboarding screens are local design previews. To review them, set `FRONTEND_DESIGN_PREVIEW=1` in the frontend's local environment and use synthetic data. These routes return 404 in production builds. The frontend auth forms and the existing account app use the same HttpOnly session cookie format.

## Contract and checks

The [monorepo OpenAPI spec](../../contracts/openapi/openapi.yaml) and [contract workflow](../../docs/api/README.md) are authoritative. The public homepage is informational. Decision 023 governs which products are enabled for intake. The funding finder links to product information. The credit gauge is illustrative.

Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and the repository OpenAPI checks from the root. `pnpm build:frontend` builds this workspace on its own.

## LPO Financing · Vendor previews

Set `FRONTEND_DESIGN_PREVIEW=1` in `apps/frontend/.env.local`, then run
`pnpm dev:frontend` from the repository root. Open [LPO Financing](http://127.0.0.1:3002/lpo)
directly or select it from [Products](http://127.0.0.1:3002/products).
Flow 1 at `/lpo` shows a vendor with trading history. Open
[Flow 2](http://127.0.0.1:3002/lpo/empty) for a verified vendor without trading history.
In Flow 2, select **Add buyer**, save the sample invitation and use **Advance (demo)**
twice to simulate approval. **New PO application** then lets you save a local draft.
Navigate to **Purchase Orders** to see it. Reload to start over.

Each vendor preview includes 15 screens and works without the backend. Use synthetic
data only. Drafts, document names, invitations, tickets and disputes are local
examples. Reloading clears preview state. The amounts and badges reflect individual
designs, which differ on some totals. Only the shared account and verification
links leave the preview. No financial operations are submitted.

For the authenticated S5 `listPurchaseOrders` integration, configure the server-only
`API_BASE_URL`, run the API and sign in. Visit
[API orders](http://127.0.0.1:3002/lpo/purchase-orders/api).
It uses the account session and shows the current API page. Filters apply to
that page. Errors and empty results never fall back to sample orders. Both
modes use the development-only preview gate. Production intake is unchanged.

## LPO Financing · Financier previews

Use the same development preview flag as the vendor pages. Start at
[Meridian Capital](http://127.0.0.1:3002/lpo/financier) or
[Flow 5 · verified without history](http://127.0.0.1:3002/lpo/financier/empty).
For Flow 6 open [live funding](http://127.0.0.1:3002/lpo/financier/opportunities?number=PO-0041&tab=live)
or select an investment, transaction description or KYC checklist title. Use sample data only.
See the [Flows 5 and 6 report](../../docs/reports/lpo-flows-5-6-implementation-report.md)
for test scenarios, signed-in routes and remaining dependencies.
