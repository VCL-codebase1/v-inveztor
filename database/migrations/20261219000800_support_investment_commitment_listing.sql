-- Up Migration
INSERT INTO public.foundation_metadata (key, value)
VALUES ('investment_commitment_list_cursor_key', gen_random_uuid()::text || gen_random_uuid()::text);

CREATE INDEX investment_commitments_org_created_id_idx
  ON public.investment_commitments (investor_organization_id, created_at DESC, id DESC);

-- Down Migration
DROP INDEX public.investment_commitments_org_created_id_idx;

DELETE FROM public.foundation_metadata WHERE key = 'investment_commitment_list_cursor_key';
