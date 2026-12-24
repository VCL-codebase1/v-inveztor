-- Up Migration
ALTER TABLE public.organizations ADD COLUMN legal_name_normalized text;

UPDATE public.organizations
SET legal_name_normalized = lower(regexp_replace(btrim(legal_name), '\s+', ' ', 'g'))
WHERE legal_name_normalized IS NULL;

ALTER TABLE public.organizations ALTER COLUMN legal_name_normalized SET NOT NULL;
CREATE INDEX organizations_legal_name_normalized_idx
  ON public.organizations (legal_name_normalized);

-- Down Migration
DROP INDEX public.organizations_legal_name_normalized_idx;
ALTER TABLE public.organizations DROP COLUMN legal_name_normalized;
