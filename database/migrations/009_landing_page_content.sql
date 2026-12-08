CREATE TABLE IF NOT EXISTS public.landing_page_content (
    id SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    content JSONB NOT NULL CHECK (jsonb_typeof(content) = 'object'),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.landing_page_news (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tag TEXT NOT NULL CHECK (length(btrim(tag)) > 0),
    display_date TEXT NOT NULL CHECK (length(btrim(display_date)) > 0),
    title TEXT NOT NULL CHECK (length(btrim(title)) > 0),
    description TEXT NOT NULL CHECK (length(btrim(description)) > 0),
    href TEXT NOT NULL CHECK (href ~* '^https?://'),
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS landing_page_news_public_order_idx
    ON public.landing_page_news (is_published, sort_order, created_at DESC);

ALTER TABLE public.landing_page_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.landing_page_news ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read landing page content" ON public.landing_page_content;
CREATE POLICY "Public can read landing page content"
    ON public.landing_page_content
    FOR SELECT
    TO anon, authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Admins can update landing page content" ON public.landing_page_content;
CREATE POLICY "Admins can update landing page content"
    ON public.landing_page_content
    FOR UPDATE
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public can read published landing news" ON public.landing_page_news;
CREATE POLICY "Public can read published landing news"
    ON public.landing_page_news
    FOR SELECT
    TO anon, authenticated
    USING (is_published = TRUE);

DROP POLICY IF EXISTS "Admins can manage landing news" ON public.landing_page_news;
CREATE POLICY "Admins can manage landing news"
    ON public.landing_page_news
    FOR ALL
    TO authenticated
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

GRANT SELECT ON public.landing_page_content, public.landing_page_news TO anon, authenticated;
GRANT UPDATE ON public.landing_page_content TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.landing_page_news TO authenticated;

INSERT INTO public.landing_page_content (id, content)
VALUES (
    1,
    $content$
    {
      "hero": {
        "announcement": "Enrollment is now open for the new school year",
        "titlePrefix": "Enroll at Colegio de Naujan the",
        "titleHighlight": "smart way",
        "description": "SMART ENROLL is the official online enrollment portal — a fast, secure, and paperless way for students to register, choose subjects, and complete requirements from any device.",
        "heroImages": [
          "/photos/920911158_1516674721525737_353258678278614186_n.jpg",
          "/photos/925058263_1516675288192347_7544417814662416540_n.jpg",
          "/photos/925639806_1516674981525711_154141066709227405_n.jpg",
          "/photos/926627757_1516674358192440_5727004365167438274_n.jpg",
          "/photos/928672700_1516675734858969_2019882054075303942_n.jpg",
          "/photos/929094601_1516684778191398_1316501225341994552_n.jpg",
          "/photos/930354619_1516673944859148_7270718008462820647_n.jpg",
          "/photos/931094840_1516679171525292_6916608336303435032_n.jpg",
          "/photos/931882599_1516675498192326_1852082021491528604_n.jpg",
          "/photos/931941995_1516677741525435_876924632419241055_n.jpg",
          "/photos/933119573_1518457638014112_7621143417061485353_n.jpg"
        ],
        "stats": [
          {"value": "100%", "label": "Paperless"},
          {"value": "24/7", "label": "Available online"},
          {"value": "3", "label": "Easy steps"}
        ]
      },
      "lpt": {
        "eyebrow": "Colegio de Naujan achievement",
        "percentage": "100%",
        "heading": "LPT passing rate",
        "description": "Celebrating the success of Colegio de Naujan’s Licensure Examination for Professional Teachers (LPT) passers."
      },
      "tesda": {
        "eyebrow": "TESDA & LGU-Naujan scholarship",
        "heading": "Train for a career in computer servicing",
        "description": "Explore the Computer Systems Servicing NC II TechVoc program offered through Colegio de Naujan.",
        "programTitle": "Computer Systems Servicing (CSS) NC II",
        "duration": "280 training hours · 35 days",
        "benefits": [
          "Free training",
          "Free assessment",
          "₱160 daily training allowance",
          "Up to ₱5,600 allowance for 35 days"
        ],
        "qualifications": [
          "18 years old or above and a bona fide Naujeño",
          "Senior High School graduate, ALS passer, or college undergraduate (2nd year)",
          "Unemployed, not enrolled, and not in another training program"
        ],
        "documents": [
          "Birth certificate (PSA/NSO/MCR)",
          "Marriage contract (for married women)",
          "High school card/Form 137 and certificate of good moral or honorable dismissal",
          "Barangay residency and indigency certificates",
          "2026 Community Tax Certificate (Cedula)"
        ],
        "documentNote": "Bring the original documents and two photocopies of each.",
        "flyerImage": "/photos/tesda-techvoc-css-nc-ii.png",
        "contactPhone": "0995-721-3219"
      },
      "features": {
        "heading": "Everything you need to enroll",
        "description": "Built for students and school staff to make enrollment simple, transparent, and reliable.",
        "items": [
          {"icon": "clipboard", "title": "Online Enrollment", "description": "Complete your enrollment in a guided step-by-step process — anytime, anywhere."},
          {"icon": "book", "title": "Subject Selection", "description": "Browse available subjects and sections, then build your ideal class schedule."},
          {"icon": "shield", "title": "Secure & Verified", "description": "Your records are protected with role-based access and verified submissions."},
          {"icon": "graduation", "title": "Track Your Progress", "description": "Monitor requirements, status, and confirmation in one student dashboard."}
        ]
      },
      "steps": {
        "heading": "How it works",
        "description": "Get enrolled in three simple steps.",
        "items": [
          {"title": "Create an account", "description": "Register as a student with your email address."},
          {"title": "Fill out the form", "description": "Submit your personal, academic, and guardian details."},
          {"title": "Get enrolled", "description": "Upload requirements and wait for confirmation from the registrar."}
        ],
        "callToAction": "Ready to begin your enrollment?"
      },
      "newsSection": {
        "eyebrow": "News & Updates",
        "heading": "Latest from the campus",
        "description": "Highlights and announcements from Colegio de Naujan.",
        "facebookLabel": "See more on Facebook"
      },
      "contact": {
        "institution": "Colegio de Naujan",
        "tagline": "Local college · Free quality tertiary education",
        "heading": "Contact us",
        "description": "Have questions about enrollment? Reach out to the office of the registrar.",
        "address": "Santiago, Naujan, Oriental Mindoro 5204, Philippines",
        "email": "colegiodenaujan@gmail.com",
        "facebook": "https://www.facebook.com/people/Colegio-De-Naujan/61574804835893/",
        "mapsQuery": "Santiago, Naujan, Oriental Mindoro 5204"
      }
    }
    $content$::JSONB
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.landing_page_news
    (tag, display_date, title, description, href, is_published, sort_order)
SELECT
    seed.tag,
    seed.display_date,
    seed.title,
    seed.description,
    seed.href,
    seed.is_published,
    seed.sort_order
FROM (
    VALUES
        (
            'Milestone',
            'April 29, 2026',
            'Pioneer batch holds first-ever commencement exercises',
            'CHED MIMAROPA joined the pioneer graduation of Colegio de Naujan — a milestone in the municipality’s effort to expand access to free, quality tertiary education.',
            'https://mimaropa.ched.gov.ph/',
            TRUE,
            0
        ),
        (
            'Achievement',
            'October 21, 2026',
            'Student places 2nd in Local Governance Quiz Bee',
            'Colegio de Naujan student Katrina T. Rufino placed second in the Local Governance Quiz Bee held during Local Government Code Month in Calapan City.',
            'https://ormindoro.gov.ph/2026/10/23/mga-mag-aaral-ng-limang-paaralan-sa-ormin-nagtagisan-sa-local-governance-quiz-bee/',
            TRUE,
            1
        )
) AS seed(tag, display_date, title, description, href, is_published, sort_order)
WHERE NOT EXISTS (
    SELECT 1 FROM public.landing_page_news news WHERE news.title = seed.title
);
