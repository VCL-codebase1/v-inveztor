-- Up Migration
CREATE TABLE public.identity_verification_resend_requests (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES public.identity_users (id) ON DELETE CASCADE,
  request_id text NOT NULL,
  requested_at timestamptz NOT NULL
);

CREATE INDEX identity_verification_resend_requests_user_idx
  ON public.identity_verification_resend_requests (user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX identity_verification_resend_requests_pending_idx
  ON public.identity_verification_resend_requests (requested_at, id)
  WHERE user_id IS NOT NULL;

-- Down Migration
DROP TABLE public.identity_verification_resend_requests;
