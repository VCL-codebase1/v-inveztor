-- Up Migration
CREATE TABLE public.investment_opportunities (
  id uuid PRIMARY KEY,
  title text NOT NULL,
  summary text,
  source_type text NOT NULL CHECK (source_type IN (
    'invoice_discounting', 'invoice_factoring', 'purchase_order', 'rent', 'salary'
  )),
  source_resource_id uuid NOT NULL,
  target_amount numeric NOT NULL CHECK (
    target_amount >= 0 AND (scale(target_amount) BETWEEN 0 AND 4) IS TRUE
  ),
  committed_amount numeric NOT NULL CHECK (
    committed_amount >= 0 AND (scale(committed_amount) BETWEEN 0 AND 4) IS TRUE
  ),
  currency text NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  indicative_return_rate text,
  disclosure_version text NOT NULL,
  status text NOT NULL CHECK (status IN ('published', 'fully_committed', 'closed', 'cancelled')),
  published_at timestamptz,
  closes_at timestamptz NOT NULL CHECK (isfinite(closes_at))
);

CREATE INDEX investment_opportunities_published_closing_idx
  ON public.investment_opportunities (closes_at, id)
  WHERE status = 'published' AND published_at IS NOT NULL;

CREATE INDEX investment_opportunities_published_source_closing_idx
  ON public.investment_opportunities (source_type, closes_at, id)
  WHERE status = 'published' AND published_at IS NOT NULL;

INSERT INTO public.foundation_metadata (key, value)
VALUES ('investment_opportunity_list_cursor_key', gen_random_uuid()::text || gen_random_uuid()::text);

-- Down Migration
DELETE FROM public.foundation_metadata WHERE key = 'investment_opportunity_list_cursor_key';
DROP TABLE public.investment_opportunities;
