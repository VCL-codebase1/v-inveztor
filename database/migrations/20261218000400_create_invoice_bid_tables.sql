-- Up Migration
CREATE TABLE public.invoice_bids (
  id uuid PRIMARY KEY,
  invoice_id uuid NOT NULL REFERENCES public.invoices (id) ON DELETE CASCADE,
  investor_organization_id uuid NOT NULL REFERENCES public.organizations (id),
  offered_amount numeric NOT NULL CHECK (
    offered_amount > 0 AND (scale(offered_amount) BETWEEN 0 AND 4) IS TRUE
  ),
  currency char(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  discount_rate numeric NOT NULL CHECK (
    discount_rate BETWEEN 0 AND 100 AND (scale(discount_rate) BETWEEN 0 AND 4) IS TRUE
  ),
  maturity_date date,
  message text,
  status text NOT NULL CHECK (status IN ('submitted', 'withdrawn', 'accepted', 'rejected', 'expired')),
  created_at timestamptz NOT NULL
);

CREATE UNIQUE INDEX invoice_bids_one_submitted_per_investor
  ON public.invoice_bids (invoice_id, investor_organization_id)
  WHERE status = 'submitted';
CREATE INDEX invoice_bids_invoice_idx ON public.invoice_bids (invoice_id);
CREATE INDEX invoice_bids_investor_idx ON public.invoice_bids (investor_organization_id);

CREATE TABLE public.invoice_bid_idempotency (
  user_id uuid NOT NULL REFERENCES public.identity_users (id) ON DELETE CASCADE,
  key_digest text NOT NULL CHECK (key_digest ~ '^[0-9a-f]{64}$'),
  payload_digest text NOT NULL CHECK (payload_digest ~ '^[0-9a-f]{64}$'),
  bid_id uuid NOT NULL UNIQUE REFERENCES public.invoice_bids (id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, key_digest)
);

-- Down Migration
DROP TABLE public.invoice_bid_idempotency;
DROP TABLE public.invoice_bids;
