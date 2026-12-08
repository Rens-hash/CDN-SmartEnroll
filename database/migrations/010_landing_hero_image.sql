-- Landing page hero background: replace the Google Maps Street View embed with an
-- uploaded campus photo. Adds a public storage bucket for landing page images and
-- migrates the stored content JSON from `streetViewEmbedUrl` to `heroImage`.

-- 1. Public bucket for landing page images (hero photo, flyers, etc.)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'landing-assets',
    'landing-assets',
    TRUE,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
)
ON CONFLICT (id) DO UPDATE
SET
    name = EXCLUDED.name,
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Storage policies: everyone can read, admins/registrars can manage.
DROP POLICY IF EXISTS "Public can read landing assets" ON storage.objects;
CREATE POLICY "Public can read landing assets"
    ON storage.objects FOR SELECT
    TO anon, authenticated
    USING (bucket_id = 'landing-assets');

DROP POLICY IF EXISTS "Admins can upload landing assets" ON storage.objects;
CREATE POLICY "Admins can upload landing assets"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'landing-assets' AND public.is_admin_or_registrar());

DROP POLICY IF EXISTS "Admins can update landing assets" ON storage.objects;
CREATE POLICY "Admins can update landing assets"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (bucket_id = 'landing-assets' AND public.is_admin_or_registrar())
    WITH CHECK (bucket_id = 'landing-assets' AND public.is_admin_or_registrar());

DROP POLICY IF EXISTS "Admins can delete landing assets" ON storage.objects;
CREATE POLICY "Admins can delete landing assets"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (bucket_id = 'landing-assets' AND public.is_admin_or_registrar());

-- 3. Migrate the hero content: swap the single hero photo / Map embed for a carousel.
UPDATE public.landing_page_content
SET
    content = jsonb_set(
        content #- '{hero,streetViewEmbedUrl}' #- '{hero,heroImage}',
        '{hero,heroImages}',
        to_jsonb(ARRAY[
            '/photos/920911158_1516674721525737_353258678278614186_n.jpg',
            '/photos/925058263_1516675288192347_7544417814662416540_n.jpg',
            '/photos/925639806_1516674981525711_154141066709227405_n.jpg',
            '/photos/926627757_1516674358192440_5727004365167438274_n.jpg',
            '/photos/928672700_1516675734858969_2019882054075303942_n.jpg',
            '/photos/929094601_1516684778191398_1316501225341994552_n.jpg',
            '/photos/930354619_1516673944859148_7270718008462820647_n.jpg',
            '/photos/931094840_1516679171525292_6916608336303435032_n.jpg',
            '/photos/931882599_1516675498192326_1852082021491528604_n.jpg',
            '/photos/931941995_1516677741525435_876924632419241055_n.jpg',
            '/photos/933119573_1518457638014112_7621143417061485353_n.jpg'
        ]::text[])
    ),
    updated_at = NOW()
WHERE id = 1
  AND (content->'hero' ? 'streetViewEmbedUrl' OR content->'hero' ? 'heroImage');
