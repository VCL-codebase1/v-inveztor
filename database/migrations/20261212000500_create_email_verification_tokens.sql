-- Up Migration
CREATE TABLE public.identity_email_verification_tokens (
  token_digest text PRIMARY KEY CHECK (token_digest ~ '^[0-9a-f]{64}$'),
  user_id uuid NOT NULL REFERENCES public.identity_users (id) ON DELETE CASCADE,
  recipient_email_digest text NOT NULL CHECK (recipient_email_digest ~ '^[0-9a-f]{64}$'),
  issued_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  invalidated_at timestamptz,
  CHECK (issued_at < expires_at AND expires_at <= issued_at + interval '24 hours'),
  CHECK (consumed_at IS NULL OR (issued_at <= consumed_at AND consumed_at < expires_at AND invalidated_at IS NULL))
);
CREATE INDEX identity_email_verification_tokens_user_idx
  ON public.identity_email_verification_tokens (user_id);

-- Down Migration
DROP TABLE public.identity_email_verification_tokens;
