# Web feature boundaries

The platform slice owns the initial connectivity state. Add business slices for authentication, dashboard, organizations, financing, invoices, purchase orders, investors, transactions, repayments and administration when the approved work requires them.

Place reusable visible components in `components/`, route composition and boundaries in `app/`, and server-side integration in `lib/`. Introduce hooks, app-level providers, services and types alongside concrete consumers. React Suspense provides the initial route and connectivity loading boundaries. Request and response types come from the contract workspace.
