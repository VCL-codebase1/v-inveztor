-- Up Migration
CREATE TABLE public.invoices (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  invoice_number text NOT NULL,
  invoice_number_normalized text NOT NULL,
  debtor_name text NOT NULL,
  debtor_organization_id uuid,
  issue_date date NOT NULL,
  due_date date NOT NULL,
  face_value numeric(18,4) NOT NULL CHECK (face_value > 0),
  currency char(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  status text NOT NULL CHECK (status IN (
    'draft', 'submitted', 'under_review', 'verified', 'rejected', 'listed',
    'partially_funded', 'funded', 'settled', 'defaulted', 'cancelled'
  )),
  description text,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  CHECK (due_date >= issue_date)
);

CREATE UNIQUE INDEX invoices_number_org_unique
  ON public.invoices (organization_id, invoice_number_normalized);

CREATE INDEX invoices_org_status_idx
  ON public.invoices (organization_id, status, created_at DESC, id DESC);

CREATE INDEX invoices_discoverable_idx
  ON public.invoices (status, created_at DESC, id DESC)
  WHERE status IN ('listed', 'partially_funded');

CREATE TABLE public.invoice_documents (
  invoice_id uuid NOT NULL REFERENCES public.invoices (id) ON DELETE CASCADE,
  document_id uuid NOT NULL REFERENCES public.verification_documents (id) ON DELETE RESTRICT,
  document_type text NOT NULL CHECK (document_type IN (
    'invoice', 'purchase_order', 'delivery_note', 'contract', 'other'
  )),
  attached_at timestamptz NOT NULL,
  PRIMARY KEY (invoice_id, document_id)
);

CREATE INDEX invoice_documents_document_idx
  ON public.invoice_documents (document_id);

-- Down Migration
DROP TABLE public.invoice_documents;
DROP TABLE public.invoices;
