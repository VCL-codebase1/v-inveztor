-- Up Migration
CREATE TABLE public.foundation_metadata (
  key text PRIMARY KEY,
  value text NOT NULL
);

-- Down Migration
DROP TABLE public.foundation_metadata;
