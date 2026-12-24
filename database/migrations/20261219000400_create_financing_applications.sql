-- Up Migration
CREATE TABLE public.financing_applications (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  product_type text NOT NULL CHECK (product_type IN (
    'invoice_discounting', 'purchase_order_financing'
  )),
  source_resource_id uuid NOT NULL,
  requested_amount numeric NOT NULL CHECK (
    requested_amount > 0 AND (scale(requested_amount) BETWEEN 0 AND 4) IS TRUE
  ),
  currency char(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  purpose json NOT NULL CHECK (json_typeof(purpose) = 'string'),
  tenor_days integer CHECK (tenor_days BETWEEN 1 AND 3650),
  metadata json CHECK (json_typeof(metadata) = 'object'),
  status text NOT NULL CHECK (status IN (
    'draft', 'submitted', 'under_review', 'more_information_required', 'approved',
    'rejected', 'withdrawn', 'funding', 'funded', 'repayment', 'completed', 'defaulted'
  )),
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);

CREATE UNIQUE INDEX financing_applications_open_source_idx
  ON public.financing_applications (organization_id, product_type, source_resource_id)
  WHERE status NOT IN ('rejected', 'withdrawn', 'completed', 'defaulted');

-- Down Migration
DROP TABLE public.financing_applications;
