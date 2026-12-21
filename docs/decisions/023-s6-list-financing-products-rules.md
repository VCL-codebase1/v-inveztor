# 023. Approved S6 financing product catalogue rules

- **Status** — Approved by the contract owner. Implementation awaits merge of this decision.
- **Sprint and operation** — S6, `listFinancingProducts`, `GET /api/v1/financing-products`.
- **Contract impact** — Catalogue, access, and pagination rules for the existing operation. Bearer authentication, the query parameters, `200 FinancingProductListResponse`, and documented errors follow [OpenAPI](../../contracts/openapi/openapi.yaml).
- **Related decision** — [018. Financing application intake](018-s5-create-financing-application-rules.md) defines enabled products and source-specific requirements.

## Catalogue

Keep the catalogue in versioned backend configuration in the repository. Return these two entries with `enabled: true`.

| Code                       | Display name             |
| -------------------------- | ------------------------ |
| `invoice_discounting`      | Invoice Discounting      |
| `purchase_order_financing` | Purchase Order Financing |

Omit `invoice_factoring`, `rent_financing`, and `salary_financing` until their intake rules are approved. Test that catalogue enablement matches application intake. Return `null` for `minimumAmount`, `maximumAmount`, and `currency`. Application intake evaluates the amount cap and currency against the applicant's source invoice or purchase order. Catalogue entries provide product guidance. A credit decision belongs to assessment and review.

## Read permissions

Require a valid bearer session and an active `owner`, `admin`, `finance`, `member`, or `viewer` membership in at least one active vendor organization. All eligible callers receive the same catalogue. Check eligibility on every page. Return `401` for missing or invalid credentials and `403` when an authenticated caller has no eligible membership. Apply existing account eligibility rules.

## Pagination

Accept only `cursor` and `limit`. The default limit is 20 and the allowed range is 1 through 100. Sort by product code ascending. Use the opaque cursor returned by the previous page to continue after its last product. Return `400` for an invalid cursor or unsupported query input, including invalid limits.

Return `page.hasMore` and `page.nextCursor` in the documented response. With `limit=1`, the first page contains Invoice Discounting and a cursor. The next page contains Purchase Order Financing and returns `hasMore: false` and `nextCursor: null`. At the default limit, both products fit on a single page.

## Implementation acceptance checks

- Verify the documented `200` response and request correlation. Verify both enabled products, catalogue alignment with intake, and null commercial fields.
- Cover each approved read role, missing or invalid bearer credentials, insufficient membership, and the same catalogue across eligible tenants.
- Verify stable order, first-page and continuation behavior, default and maximum limits, and `400` for invalid query inputs.
- Run the [contract test matrix](../../contracts/governance/test-matrix.yaml) cases against NestJS in the implementation PR.

`acceptBid`, Monnify work, and staging promotion remain on hold.
