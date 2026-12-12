# Contributing

Use `dev` as the integration branch. Promote `dev` into `staging` for deployment and team verification. Promote the verified `staging` revision into `main` for a production release. Branch from `dev` for short-lived work such as `feature/organization-memberships`, `fix/readiness-timeout`, `chore/update-tooling`, or `release/v1.1`. Write descriptive, imperative commits, for example `fix(api): bound readiness query time`.

Open a pull request with the expected behavior, scope, validation commands, and links to decisions or approved changes. Ask the affected frontend/backend reviewers to check the change. Include deployment and recovery notes for schema changes. Use the PR checklist and keep changes small enough for meaningful review.

## Review and merge ownership

`@micha-tech`, the Engineering Lead and CTO, is the primary reviewer and owns the merge decision for pull requests into `dev` and promotion pull requests into `staging` and `main`. Developers leave the merge to the engineering lead after required approvals, review threads, and CI checks are complete.

When `@micha-tech` authors a pull request, an independent reviewer must approve it. `@VCL-codebase1` remains an eligible code owner where listed. Reviewers act from their own accounts. GitHub requires one approval each for `dev`, `staging`, and `main`, including a code-owner approval where applicable.

## Development standards

- Use Prettier, strict TypeScript, and framework lint. Use camelCase for values, PascalCase for types and React components, and kebab-case filenames.
- Import across workspaces through package exports. Within the backend, depend on the owning module's public application interface. Keep request DTOs and ORM records at their respective boundaries.
- Add behavior tests for meaningful failures and success paths. Integration tests that change data must use the disposable test database.
- Propose and approve contract changes before implementation. Update the specification, registry, and generated artifacts together. See [API governance](docs/api/README.md).
- Add SQL migrations in timestamp order and review locks, transaction boundaries, deployment ordering, and recovery. Never edit a migration after it has run in a shared environment. See [database workflow](docs/database/README.md).
