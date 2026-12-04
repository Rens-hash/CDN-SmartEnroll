-- Local development accounts only. Change these passwords before using any
-- shared or production Supabase project.

SET search_path = public, extensions;

INSERT INTO auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    confirmation_token,
    recovery_token,
    email_change,
    email_change_token_new,
    email_change_token_current,
    reauthentication_token,
    phone_change,
    phone_change_token,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    is_sso_user,
    is_anonymous
)
VALUES
    (
        '00000000-0000-4000-8000-000000000001'::uuid,
        '00000000-0000-0000-0000-000000000000'::uuid,
        'authenticated',
        'authenticated',
        'admin@cdn.edu.ph',
        crypt('Admin@CDN2024', gen_salt('bf')),
        now(),
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"first_name":"System","last_name":"Administrator"}'::jsonb,
        now(),
        now(),
        false,
        false
    ),
    (
        '00000000-0000-4000-8000-000000000002'::uuid,
        '00000000-0000-0000-0000-000000000000'::uuid,
        'authenticated',
        'authenticated',
        'registrar@cdn.edu.ph',
        crypt('Registrar@CDN2024', gen_salt('bf')),
        now(),
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '{"provider":"email","providers":["email"]}'::jsonb,
        '{"first_name":"College","last_name":"Registrar"}'::jsonb,
        now(),
        now(),
        false,
        false
    )
ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    encrypted_password = EXCLUDED.encrypted_password,
    email_confirmed_at = EXCLUDED.email_confirmed_at,
    raw_app_meta_data = EXCLUDED.raw_app_meta_data,
    raw_user_meta_data = EXCLUDED.raw_user_meta_data,
    updated_at = now();

INSERT INTO auth.identities (
    provider_id,
    user_id,
    identity_data,
    provider,
    created_at,
    updated_at
)
SELECT
    u.id::text,
    u.id,
    jsonb_build_object(
        'sub', u.id::text,
        'email', u.email,
        'email_verified', true,
        'phone_verified', false
    ),
    'email',
    now(),
    now()
FROM auth.users AS u
WHERE u.id IN (
    '00000000-0000-4000-8000-000000000001'::uuid,
    '00000000-0000-4000-8000-000000000002'::uuid
)
ON CONFLICT (provider_id, provider) DO NOTHING;

INSERT INTO public.users (id, email, role, is_active)
VALUES
    ('00000000-0000-4000-8000-000000000001'::uuid, 'admin@cdn.edu.ph', 'admin', true),
    ('00000000-0000-4000-8000-000000000002'::uuid, 'registrar@cdn.edu.ph', 'registrar', true)
ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    role = EXCLUDED.role,
    is_active = EXCLUDED.is_active;

INSERT INTO public.admin_profiles (user_id, first_name, last_name, position, contact_number)
VALUES
    (
        '00000000-0000-4000-8000-000000000001'::uuid,
        'System',
        'Administrator',
        'System Administrator',
        '09123456789'
    ),
    (
        '00000000-0000-4000-8000-000000000002'::uuid,
        'College',
        'Registrar',
        'College Registrar',
        '09123456789'
    )
ON CONFLICT (user_id) DO UPDATE SET
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    position = EXCLUDED.position,
    contact_number = EXCLUDED.contact_number;
