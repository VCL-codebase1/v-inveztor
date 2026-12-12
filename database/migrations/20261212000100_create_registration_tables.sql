-- Up Migration
CREATE TABLE public.identity_users (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE,
  phone_number text,
  first_name text NOT NULL,
  last_name text NOT NULL,
  password_hash text NOT NULL,
  status text NOT NULL CHECK (status IN ('pending_verification', 'active', 'suspended', 'closed')),
  email_verified boolean NOT NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);

CREATE TABLE public.identity_sessions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.identity_users (id),
  access_token_digest text NOT NULL UNIQUE,
  refresh_token_digest text NOT NULL UNIQUE,
  access_expires_at timestamptz NOT NULL,
  refresh_expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL,
  CHECK (created_at < access_expires_at AND access_expires_at < refresh_expires_at)
);
CREATE INDEX identity_sessions_user_idx ON public.identity_sessions (user_id);

CREATE TABLE public.identity_audit_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_user_id uuid NOT NULL REFERENCES public.identity_users (id),
  target_user_id uuid NOT NULL REFERENCES public.identity_users (id),
  action text NOT NULL,
  result text NOT NULL,
  request_id text NOT NULL,
  occurred_at timestamptz NOT NULL
);

-- Down Migration
DROP TABLE public.identity_audit_events;
DROP TABLE public.identity_sessions;
DROP TABLE public.identity_users;
