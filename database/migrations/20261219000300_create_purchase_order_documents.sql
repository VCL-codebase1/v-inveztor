-- Up Migration
CREATE TABLE public.purchase_order_documents (
  purchase_order_id uuid NOT NULL REFERENCES public.purchase_orders (id) ON DELETE CASCADE,
  document_id uuid NOT NULL REFERENCES public.verification_documents (id) ON DELETE RESTRICT,
  document_type text NOT NULL CHECK (document_type IN (
    'invoice', 'purchase_order', 'delivery_note', 'contract', 'other'
  )),
  attached_at timestamptz NOT NULL,
  PRIMARY KEY (purchase_order_id, document_id)
);

CREATE INDEX purchase_order_documents_document_idx
  ON public.purchase_order_documents (document_id);

-- Down Migration
DROP TABLE public.purchase_order_documents;
