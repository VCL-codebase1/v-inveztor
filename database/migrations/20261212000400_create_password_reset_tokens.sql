-- Up Migration
ALTER TABLE public.identity_password_reset_requests
  ADD COLUMN invalidated_at timestamptz;

CREATE TABLE public.identity_password_reset_tokens (
  token_digest text PRIMARY KEY CHECK (token_digest ~ '^[0-9a-f]{64}$'),
  password_reset_request_id uuid NOT NULL UNIQUE
    REFERENCES public.identity_password_reset_requests (id) ON DELETE CASCADE,
  recipient_email_digest text NOT NULL CHECK (recipient_email_digest ~ '^[0-9a-f]{64}$'),
  issued_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  CHECK (issued_at < expires_at AND expires_at <= issued_at + interval '30 minutes'),
  CHECK (consumed_at IS NULL OR (issued_at <= consumed_at AND consumed_at < expires_at))
);

-- Down Migration
DROP TABLE public.identity_password_reset_tokens;
ALTER TABLE public.identity_password_reset_requests DROP COLUMN invalidated_at;
