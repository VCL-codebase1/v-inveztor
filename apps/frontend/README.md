# V-Inveztor frontend

Next.js and Tailwind CSS site for the V-Inveztor funding and financing marketplace.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Design system

Shared values live in `src/styles/tokens.css`. Component styles that consume those tokens live in `src/styles/components.css`.

Reusable pieces:

- `Button`, `GlassCard`, `Container`, `Field`, `Input`, `Select`, `Logo`, `SectionHeading`
- Layout: `Header`, `Footer`, `SiteShell`

A visual reference is available at `/design-system`.

## Units

Type, spacing, radii, and layout use relative units (`rem`, `em`, `%`, `clamp`) so the interface scales across viewports.
