-- Up Migration
ALTER TABLE public.invoices
  ALTER COLUMN face_value TYPE numeric,
  ADD CONSTRAINT invoices_face_value_scale CHECK (scale(face_value) BETWEEN 0 AND 4 IS TRUE);

-- Down Migration
ALTER TABLE public.invoices
  DROP CONSTRAINT invoices_face_value_scale,
  ALTER COLUMN face_value TYPE numeric(18,4);
