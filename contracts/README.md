# API contract workspace

The [active specification](openapi/openapi.yaml) is the only editable API contract. The [3.0.3 release baseline](openapi/baselines/v1.0.0.yaml) exactly matches the supplied source and baseline. The two supplied ZIPs were byte-identical. The handoff guidance, manifest, endpoint register, sprint plan, test matrix and original allow-list are retained in [handoff](handoff/) and [governance](governance/). The preserved handoff describes the standalone pack layout and historical tooling. Follow the [monorepo governance guide](../docs/api/README.md) for current commands.

The generated JSON bundle lives in `generated/`. Generated TypeScript declarations live in `packages/contracts/generated/` to keep package exports self-contained.
