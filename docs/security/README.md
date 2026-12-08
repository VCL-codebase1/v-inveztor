# Security and financial correctness

The foundation validates runtime configuration, rejects unrecognized input properties and uses an explicit CORS allow-list. Helmet adds API security headers. The web app adds frame, content-type, permissions and referrer headers. Use HTTPS and gateway controls in approved environments. Configure the future gateway to keep health probes on trusted networks in line with the architecture reference. Application containers run as the `node` user.

Use a secret manager in deployed environments. The checked-in examples contain loopback-only development values. Separate environment, migration, and runtime roles. Keep credentials and PII out of logs. HTTP logs use correlation IDs, method, route template, status, and duration. For application audit events, persist actor, organization, action, target, result, timestamp and request ID, with controlled access and immutable history. Define retention with compliance owners.

Before shipping a financing slice, review the following invariants and exercise them in tests:

- Use explicit ISO currency and decimal-safe amounts at the HTTP and storage boundaries. Use approved integer minor units or PostgreSQL numeric with explicit precision and a decimal-safe arithmetic library. Record scale and rounding as approved policy. Keep IEEE-754 numbers out of authoritative monetary calculations.
- Persist idempotency keys with the canonical request hash and original result in the same transaction as the financial effect. A replay returns the original result. A changed request with the same key returns a conflict. Constrain keys per principal and operation and test concurrent replay.
- Use unique traceable transaction IDs and explicit permitted state transitions. Keep auditable histories. Use atomic local transactions, appropriate constraints and locking, and compensating records for reversals.
- Check authorization for each resource and organization. Cover cross-tenant access, stale membership, and privilege boundaries in integration tests.

The handoff [release gates](../../contracts/handoff/RELEASE_GATES.md) and [product decisions](../../contracts/handoff/PRODUCT_DECISIONS_REQUIRED.md) govern the applicable sign-offs for later releases.
