-- Up Migration
INSERT INTO public.foundation_metadata (key, value)
VALUES ('financing_application_list_cursor_key', gen_random_uuid()::text || gen_random_uuid()::text);

CREATE INDEX financing_applications_org_created_id_idx
  ON public.financing_applications (organization_id, created_at DESC, id DESC);

-- Down Migration
DROP INDEX public.financing_applications_org_created_id_idx;

DELETE FROM public.foundation_metadata WHERE key = 'financing_application_list_cursor_key';
