-- The client reads the signed-in user's role from public.users.
-- RLS still limits authenticated users to their own row.
GRANT SELECT ON TABLE public.users TO authenticated;
