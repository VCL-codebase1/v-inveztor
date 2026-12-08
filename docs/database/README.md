# PostgreSQL and migrations

The architecture reference proposes PostgreSQL, `pg`, Kysely and node-pg-migrate. The initial migration creates a technical metadata table. Readiness executes a bounded query against that table, which also detects an unmigrated database. Liveness remains independent of database availability.

```sh
pnpm docker:up
pnpm db:migrate
pnpm db:seed
pnpm db:migrate --test
pnpm test:e2e
```

Apply numbered UTC timestamp SQL migrations in `database/migrations`. Use the existing migration's up/down markers. Test both a fresh database and an upgrade from the previous revision with representative data. Review indexes, lock duration, data backfills, role grants and app-version compatibility before approval. node-pg-migrate serializes migration runs and records completed versions in `public.pgmigrations`. Run deployments with a separate migration role and give the runtime role only the required table access. For the bootstrap runtime, that means SELECT on `public.foundation_metadata`.

The development seed is repeatable, restricted to loopback and the `inveztor` database, and refuses production mode. Keep actual customer data out of seeds.

For a disposable test database, roll back and reapply the latest migration with:

```sh
node database/scripts/migrate.mjs down --test
pnpm db:migrate --test
```

The initial down migration drops the technical metadata table. For shared data, prefer a forward fix and assess compatibility, restore options and data loss before any rollback. For a deliberate local reset, inspect `docker volume inspect v-inveztor_postgres_data` and confirm it is the intended development volume. Then stop Compose with `pnpm docker:down`, remove that specific volume using `docker volume rm v-inveztor_postgres_data`, and repeat setup.

The API owns one Kysely/pg pool and closes it during Nest shutdown. Keep transaction boundaries in application services and pass the Kysely transaction handle into participating queries. Use parameterized SQL and translate expected database errors into stable application errors. Log the correlation ID and error class. Avoid returning raw SQL, provider errors, or connection details.
