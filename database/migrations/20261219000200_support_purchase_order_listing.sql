-- Up Migration
INSERT INTO public.foundation_metadata (key, value)
VALUES ('purchase_order_list_cursor_key', gen_random_uuid()::text || gen_random_uuid()::text);

CREATE INDEX purchase_orders_org_created_id_idx
  ON public.purchase_orders (organization_id, created_at DESC, id DESC);

-- Down Migration
DROP INDEX public.purchase_orders_org_created_id_idx;

DELETE FROM public.foundation_metadata WHERE key = 'purchase_order_list_cursor_key';
