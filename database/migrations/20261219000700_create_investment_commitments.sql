-- Up Migration
CREATE TABLE public.investment_commitments (
  id uuid PRIMARY KEY,
  opportunity_id uuid NOT NULL REFERENCES public.investment_opportunities (id),
  investor_organization_id uuid NOT NULL REFERENCES public.organizations (id),
  amount numeric NOT NULL CHECK (amount > 0 AND (scale(amount) BETWEEN 0 AND 4) IS TRUE),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  status text NOT NULL CHECK (status = 'initiated'),
  acknowledged_disclosure_version text NOT NULL,
  actor_user_id uuid NOT NULL REFERENCES public.identity_users (id),
  request_id text NOT NULL,
  created_at timestamptz NOT NULL,
  UNIQUE (opportunity_id, investor_organization_id)
);

CREATE TABLE public.investment_commitment_idempotency (
  user_id uuid NOT NULL REFERENCES public.identity_users (id),
  key_digest text NOT NULL CHECK (key_digest ~ '^[0-9a-f]{64}$'),
  payload_digest text NOT NULL CHECK (payload_digest ~ '^[0-9a-f]{64}$'),
  commitment_id uuid NOT NULL UNIQUE REFERENCES public.investment_commitments (id) ON DELETE CASCADE,
  response jsonb NOT NULL,
  PRIMARY KEY (user_id, key_digest)
);

-- Down Migration
DROP TABLE public.investment_commitment_idempotency;
DROP TABLE public.investment_commitments;
