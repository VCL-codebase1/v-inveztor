-- Up Migration
CREATE TABLE public.financial_transactions (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations (id),
  type text NOT NULL CHECK (type IN ('commitment', 'funding', 'repayment', 'fee', 'refund', 'adjustment', 'payout')),
  status text NOT NULL CHECK (
    status IN ('pending', 'processing', 'succeeded', 'failed', 'reversed', 'requires_action')
  ),
  amount numeric NOT NULL CHECK (amount >= 0 AND (scale(amount) BETWEEN 0 AND 4) IS TRUE),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  reference text NOT NULL,
  created_at timestamptz NOT NULL CHECK (isfinite(created_at)),
  completed_at timestamptz CHECK (isfinite(completed_at))
);

CREATE INDEX financial_transactions_org_created_id_idx
  ON public.financial_transactions (organization_id, created_at DESC, id DESC);

INSERT INTO public.foundation_metadata (key, value)
VALUES ('transaction_list_cursor_key', gen_random_uuid()::text || gen_random_uuid()::text);

-- Down Migration
DELETE FROM public.foundation_metadata WHERE key = 'transaction_list_cursor_key';
DROP TABLE public.financial_transactions;
