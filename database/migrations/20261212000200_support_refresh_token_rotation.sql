-- Up Migration
ALTER TABLE public.identity_sessions
  ADD COLUMN revoked_at timestamptz;

CREATE TABLE public.identity_refresh_token_history (
  refresh_token_digest text PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES public.identity_sessions (id) ON DELETE CASCADE,
  consumed_at timestamptz NOT NULL
);

CREATE INDEX identity_refresh_token_history_session_idx
  ON public.identity_refresh_token_history (session_id);

-- Down Migration
DROP TABLE public.identity_refresh_token_history;
ALTER TABLE public.identity_sessions DROP COLUMN revoked_at;
