-- Up Migration
CREATE TABLE public.verification_documents (
  id uuid PRIMARY KEY,
  owner_user_id uuid NOT NULL REFERENCES public.identity_users (id) ON DELETE CASCADE,
  subject_type text NOT NULL CHECK (subject_type IN ('user', 'organization')),
  subject_id uuid NOT NULL,
  file_name text NOT NULL,
  content_type text NOT NULL,
  size_bytes bigint NOT NULL CHECK (size_bytes > 0),
  purpose text NOT NULL CHECK (purpose IN ('kyc', 'invoice', 'purchase_order', 'supporting_document')),
  upload_token_digest text NOT NULL,
  status text NOT NULL CHECK (status IN ('uploaded', 'scanning', 'available', 'rejected')),
  upload_expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);

CREATE INDEX verification_documents_subject_idx
  ON public.verification_documents (subject_type, subject_id, status);

CREATE TABLE public.verification_submissions (
  id uuid PRIMARY KEY,
  subject_type text NOT NULL CHECK (subject_type IN ('user', 'organization')),
  subject_id uuid NOT NULL,
  verification_type text NOT NULL CHECK (verification_type IN ('identity', 'business', 'address', 'bank_account')),
  status text NOT NULL CHECK (status IN ('submitted', 'under_review', 'approved', 'rejected', 'more_information_required')),
  reason_code text,
  review_reason text,
  notes text,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);

CREATE UNIQUE INDEX verification_submissions_active_unique
  ON public.verification_submissions (subject_type, subject_id, verification_type)
  WHERE status IN ('submitted', 'under_review', 'more_information_required');

CREATE INDEX verification_submissions_subject_idx
  ON public.verification_submissions (subject_type, subject_id, created_at DESC, id DESC);

CREATE TABLE public.verification_submission_documents (
  submission_id uuid NOT NULL REFERENCES public.verification_submissions (id) ON DELETE CASCADE,
  document_id uuid NOT NULL REFERENCES public.verification_documents (id) ON DELETE RESTRICT,
  PRIMARY KEY (submission_id, document_id)
);

CREATE TABLE public.credit_assessments (
  id uuid PRIMARY KEY,
  subject_type text NOT NULL CHECK (subject_type IN ('user', 'organization')),
  subject_id uuid NOT NULL,
  purpose text NOT NULL CHECK (purpose IN ('invoice_financing', 'purchase_order_financing', 'rent_financing', 'salary_financing')),
  application_id uuid,
  status text NOT NULL CHECK (status IN ('queued', 'in_progress', 'completed', 'failed')),
  outcome text CHECK (outcome IN ('eligible', 'ineligible', 'manual_review')),
  reason_codes text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL,
  completed_at timestamptz
);

CREATE UNIQUE INDEX credit_assessments_active_unique
  ON public.credit_assessments (subject_type, subject_id, purpose)
  WHERE status IN ('queued', 'in_progress');

CREATE INDEX credit_assessments_subject_idx
  ON public.credit_assessments (subject_type, subject_id, created_at DESC, id DESC);

-- Down Migration
DROP TABLE public.credit_assessments;
DROP TABLE public.verification_submission_documents;
DROP TABLE public.verification_submissions;
DROP TABLE public.verification_documents;
