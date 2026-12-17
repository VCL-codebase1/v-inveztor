# Contributing

Use `dev` as the integration branch and `main` for production release PRs from `dev`. Branch from `dev` for short-lived work such as `feature/organization-memberships`, `fix/readiness-timeout`, `chore/update-tooling`, or `release/v1.1`. Write descriptive, imperative commits, for example `fix(api): bound readiness query time`.

Open a pull request with the expected behavior, scope, validation commands, and links to decisions or approved changes. Ask the affected frontend/backend reviewers to check the change. Include deployment and recovery notes for schema changes. Use the PR checklist and keep changes small enough for meaningful review.

For AI-agent or human implementation work, follow the governed flow in [`AGENTS.md`](AGENTS.md): read contract/governance sources first, implement only approved operation IDs/scope, run required gates with evidence, and use `docs/templates/implementation-report.md` for non-trivial handoffs.

- Use Prettier, strict TypeScript, and framework lint. Use camelCase for values, PascalCase for types and React components, and kebab-case filenames.
- Import across workspaces through package exports. Within the backend, depend on the owning module's public application interface. Keep request DTOs and ORM records at their respective boundaries.
- Add behavior tests for meaningful failures and success paths. Integration tests that change data must use the disposable test database.
- Propose and approve contract changes before implementation. Update the specification, registry, and generated artifacts together. See [API governance](docs/api/README.md).
- Add SQL migrations in timestamp order and review locks, transaction boundaries, deployment ordering, and recovery. Never edit a migration after it has run in a shared environment. See [database workflow](docs/database/README.md).
