-- Up Migration
CREATE TABLE public.purchase_orders (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  purchase_order_number text NOT NULL,
  purchase_order_number_normalized text NOT NULL,
  supplier_name text NOT NULL,
  buyer_name text NOT NULL,
  issue_date date NOT NULL,
  expected_delivery_date date,
  order_value numeric NOT NULL CHECK (
    order_value > 0 AND (scale(order_value) BETWEEN 0 AND 4) IS TRUE
  ),
  currency char(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  status text NOT NULL CHECK (status IN (
    'draft', 'submitted', 'under_review', 'approved', 'rejected', 'funding', 'funded',
    'completed', 'cancelled'
  )),
  description text,
  created_at timestamptz NOT NULL,
  CONSTRAINT purchase_orders_org_number_key UNIQUE (
    organization_id, purchase_order_number_normalized
  ),
  CHECK (expected_delivery_date >= issue_date)
);

-- Down Migration
DROP TABLE public.purchase_orders;
