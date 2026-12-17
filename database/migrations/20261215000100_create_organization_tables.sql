-- Up Migration
ALTER TABLE public.identity_sessions
  ADD COLUMN user_agent text,
  ADD COLUMN ip_address text,
  ADD COLUMN last_seen_at timestamptz;

UPDATE public.identity_sessions SET last_seen_at = created_at WHERE last_seen_at IS NULL;
ALTER TABLE public.identity_sessions ALTER COLUMN last_seen_at SET NOT NULL;

CREATE TABLE public.organizations (
  id uuid PRIMARY KEY,
  legal_name text NOT NULL,
  trading_name text,
  type text NOT NULL CHECK (type IN ('vendor', 'investor', 'corporate', 'other')),
  registration_number text,
  status text NOT NULL CHECK (status IN ('draft', 'pending_verification', 'active', 'suspended', 'rejected')),
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);

CREATE TABLE public.organization_members (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.identity_users (id),
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'finance', 'member', 'viewer')),
  status text NOT NULL CHECK (status IN ('invited', 'active', 'suspended')),
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (organization_id, user_id)
);
CREATE INDEX organization_members_user_idx ON public.organization_members (user_id, status);

CREATE TABLE public.organization_invitations (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'finance', 'member', 'viewer')),
  status text NOT NULL CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL
);
CREATE INDEX organization_invitations_org_idx ON public.organization_invitations (organization_id, status);

-- Down Migration
DROP TABLE public.organization_invitations;
DROP TABLE public.organization_members;
DROP TABLE public.organizations;
ALTER TABLE public.identity_sessions
  DROP COLUMN last_seen_at,
  DROP COLUMN ip_address,
  DROP COLUMN user_agent;
