INSERT INTO public.foundation_metadata (key, value)
VALUES ('bootstrap_seed', '1')
ON CONFLICT (key) DO NOTHING;
