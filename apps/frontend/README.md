# V-Inveztor frontend

Next.js and Tailwind CSS site for the V-Inveztor funding and financing marketplace.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Design system

Shared values live in `src/styles/tokens.css`. Layout and page styling uses Tailwind utilities. Reusable primitives take size, shape, and extra classes through props and `cn`.

Reusable pieces:

- `Button`, `GlassCard`, `Container`, `Field`, `Input`, `Select`, `Logo`, `SectionHeading`, `Pill`
- Layout: `Header`, `Footer`, `SiteShell`
- Dashboard: `DashCard`

A visual reference is available at `/design-system`.

## Units

Type, spacing, radii, and layout use relative units (`rem`, `em`, `%`, `clamp`) so the interface scales across viewports.

## API contract

This app consumes the Inveztor OpenAPI contract (`openapi/openapi.yaml`). Do not invent endpoints or DTOs outside that contract.

```bash
# Install tools, then validate
npm install
npm run api:lint
npm run api:registry
npm run test:contract
npm run api:types

# Mock API for local UI work (Prism on :4010)
npm run api:mock
```

Set `NEXT_PUBLIC_API_BASE_URL` from `.env.example`. Local Prism serves paths at `http://localhost:4010` (without `/api/v1`); real backends use the contract server base `/api/v1`. Typed client: `src/lib/api/client.ts`.

Reference docs also live under `inveztor-openapi-contract-pack-v1/docs/`.
