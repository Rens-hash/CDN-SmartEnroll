import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/AuthContext'
import AnimatedBackground from '../components/common/AnimatedBackground'
import {
  GraduationCap,
  LogIn,
  UserPlus,
  BookOpen,
  ClipboardList,
  ShieldCheck,
  Menu,
  X,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  Newspaper,
  CalendarDays,
  MapPin,
  Mail,
  Facebook,
  ExternalLink,
  Building2,
  Award,
} from 'lucide-react'

const CONTACT = {
  address: 'Santiago, Naujan, Oriental Mindoro 5204, Philippines',
  email: 'colegiodenaujan@gmail.com',
  facebook: 'https://www.facebook.com/people/Colegio-De-Naujan/61574804835893/',
  mapsQuery: 'Santiago, Naujan, Oriental Mindoro 5204',
}

const CAMPUS_STREET_VIEW =
  'https://www.google.com/maps/embed?pb=!4v1796700000000!6m8!1m7!1sKKHxF0qc3pdvFeuuPP4FaA!2m2!1d13.3066964!2d121.2920006!3f139.58!4f-5.45!5f0.7820865974627469'

const NEWS = [
  {
    tag: 'Milestone',
    date: 'April 29, 2026',
    title: 'Pioneer batch holds first-ever commencement exercises',
    description:
      'CHED MIMAROPA joined the pioneer graduation of Colegio de Naujan — a milestone in the municipality’s effort to expand access to free, quality tertiary education.',
    href: 'https://mimaropa.ched.gov.ph/',
  },
  {
    tag: 'Achievement',
    date: 'October 21, 2026',
    title: 'Student places 2nd in Local Governance Quiz Bee',
    description:
      'Colegio de Naujan student Katrina T. Rufino placed second in the Local Governance Quiz Bee held during Local Government Code Month in Calapan City.',
    href: 'https://ormindoro.gov.ph/2026/10/23/mga-mag-aaral-ng-limang-paaralan-sa-ormin-nagtagisan-sa-local-governance-quiz-bee/',
  },
] as const

const FEATURES = [
  {
    icon: ClipboardList,
    title: 'Online Enrollment',
    description: 'Complete your enrollment in a guided step-by-step process — anytime, anywhere.',
  },
  {
    icon: BookOpen,
    title: 'Subject Selection',
    description: 'Browse available subjects and sections, then build your ideal class schedule.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure & Verified',
    description: 'Your records are protected with role-based access and verified submissions.',
  },
  {
    icon: GraduationCap,
    title: 'Track Your Progress',
    description: 'Monitor requirements, status, and confirmation in one student dashboard.',
  },
] as const

const STEPS = [
  { title: 'Create an account', description: 'Register as a student with your email address.' },
  { title: 'Fill out the form', description: 'Submit your personal, academic, and guardian details.' },
  { title: 'Get enrolled', description: 'Upload requirements and wait for confirmation from the registrar.' },
] as const

export default function LandingPage() {
  const { user, role } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)

  const isLoggedIn = Boolean(user && role)
  const dashboardPath = role === 'student' ? '/student/dashboard' : '/admin/dashboard'

  const navLinks = [
    { label: 'Features', href: '#features' },
    { label: 'How it works', href: '#how-it-works' },
    { label: 'LPT Pass Rate', href: '#lpt-achievement' },
    { label: 'TESDA Training', href: '#tesda-offerings' },
    { label: 'News', href: '#news' },
    { label: 'Contact', href: '#contact' },
  ]

  return (
    <div className="relative min-h-screen overflow-x-hidden text-white">
      <AnimatedBackground />

      {/* ===== Navigation ===== */}
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-4 sm:pt-4">
        <div className="mx-auto max-w-7xl">
          <div className="glass-card flex h-16 items-center justify-between rounded-2xl px-4 shadow-lg shadow-black/10 sm:px-6">
            <Link to="/" className="flex items-center gap-3">
              <img
                src="/logo.jpg"
                alt="Colegio de Naujan"
                className="h-10 w-10 rounded-full border-2 border-secondary-400 object-cover shadow"
              />
              <div className="leading-tight">
                <p className="text-sm font-bold tracking-wide sm:text-base">SMART ENROLL</p>
                <p className="text-[10px] text-primary-200 sm:text-xs">Colegio de Naujan</p>
              </div>
            </Link>

            <nav className="hidden items-center gap-8 lg:flex">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="text-sm font-medium text-primary-100 transition-colors hover:text-white"
                >
                  {link.label}
                </a>
              ))}
            </nav>

            <div className="hidden items-center gap-2 lg:flex">
              {isLoggedIn ? (
                <Link
                  to={dashboardPath}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-secondary-300 to-secondary-500 px-5 py-2 text-sm font-semibold text-gray-900 shadow-lg shadow-secondary-500/25 transition-transform hover:scale-[1.03]"
                >
                  Go to Dashboard <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="rounded-full px-4 py-2 text-sm font-medium text-primary-100 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-secondary-300 to-secondary-500 px-5 py-2 text-sm font-semibold text-gray-900 shadow-lg shadow-secondary-500/25 transition-transform hover:scale-[1.03]"
                  >
                    Get Started <ArrowRight className="h-4 w-4" />
                  </Link>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex items-center justify-center rounded-full p-2 text-primary-100 transition-colors hover:bg-white/10 lg:hidden"
              aria-label="Toggle menu"
            >
              {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>

          {/* Mobile menu */}
          {menuOpen && (
            <div className="glass-card mt-2 rounded-2xl p-4 lg:hidden">
              <nav className="flex flex-col gap-2">
                {navLinks.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMenuOpen(false)}
                    className="rounded-xl px-3 py-2 text-sm font-medium text-primary-100 hover:bg-white/10"
                  >
                    {link.label}
                  </a>
                ))}
                <div className="mt-2 flex flex-col gap-2">
                  {isLoggedIn ? (
                    <Link
                      to={dashboardPath}
                      className="rounded-full bg-gradient-to-r from-secondary-300 to-secondary-500 px-4 py-2 text-center text-sm font-semibold text-gray-900"
                    >
                      Go to Dashboard
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        className="rounded-full border border-white/20 px-4 py-2 text-center text-sm font-medium text-primary-100"
                      >
                        Sign In
                      </Link>
                      <Link
                        to="/register"
                        className="rounded-full bg-gradient-to-r from-secondary-300 to-secondary-500 px-4 py-2 text-center text-sm font-semibold text-gray-900"
                      >
                        Get Started
                      </Link>
                    </>
                  )}
                </div>
              </nav>
            </div>
          )}
        </div>
      </header>

      {/* ===== Hero ===== */}
      <section className="relative mx-auto flex min-h-screen max-w-7xl flex-col items-center justify-center px-4 pt-28 pb-16 text-center sm:px-6 lg:px-8">
        <div
          className="pointer-events-none absolute inset-y-0 left-1/2 w-screen -translate-x-1/2 overflow-hidden"
          aria-hidden="true"
        >
          <iframe
            title="Google Maps Street View near Colegio de Naujan"
            src={CAMPUS_STREET_VIEW}
            className="absolute inset-0 h-full w-full border-0"
            loading="eager"
            referrerPolicy="no-referrer-when-downgrade"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-primary-950/60 via-primary-950/50 to-primary-950/70" />
        </div>

        <span className="reveal mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-primary-100 backdrop-blur-sm sm:text-sm">
          <Sparkles className="h-3.5 w-3.5 text-secondary-300" />
          Enrollment is now open for the new school year
        </span>

        <h1
          className="reveal max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight drop-shadow-sm sm:text-5xl lg:text-7xl"
          style={{ animationDelay: '0.1s' }}
        >
          Enroll at Colegio de Naujan the{' '}
          <span className="bg-gradient-to-r from-secondary-200 via-secondary-400 to-secondary-500 bg-clip-text text-transparent">
            smart way
          </span>
        </h1>

        <p
          className="reveal mt-6 max-w-2xl text-base text-primary-100 sm:text-lg"
          style={{ animationDelay: '0.2s' }}
        >
          SMART ENROLL is the official online enrollment portal — a fast, secure, and paperless way
          for students to register, choose subjects, and complete requirements from any device.
        </p>

        <div
          className="reveal mt-10 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row sm:gap-4"
          style={{ animationDelay: '0.3s' }}
        >
          {isLoggedIn ? (
            <Link
              to={dashboardPath}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-secondary-300 to-secondary-500 px-8 py-3.5 text-base font-semibold text-gray-900 shadow-xl shadow-secondary-500/25 transition-transform hover:scale-[1.03] sm:w-auto"
            >
              Go to Dashboard <ArrowRight className="h-5 w-5" />
            </Link>
          ) : (
            <>
              <Link
                to="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-secondary-300 to-secondary-500 px-8 py-3.5 text-base font-semibold text-gray-900 shadow-xl shadow-secondary-500/25 transition-transform hover:scale-[1.03] sm:w-auto"
              >
                <UserPlus className="h-5 w-5" /> Register as Student
              </Link>
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/25 bg-white/5 px-8 py-3.5 text-base font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/15 sm:w-auto"
              >
                <LogIn className="h-5 w-5" /> Sign In
              </Link>
            </>
          )}
        </div>

        {/* Quick stats */}
        <div
          className="reveal mt-16 grid w-full max-w-3xl grid-cols-3 gap-3 sm:gap-6"
          style={{ animationDelay: '0.4s' }}
        >
          {[
            { value: '100%', label: 'Paperless' },
            { value: '24/7', label: 'Available online' },
            { value: '3', label: 'Easy steps' },
          ].map((stat) => (
            <div key={stat.label} className="glass-card rounded-2xl p-4 sm:p-5">
              <p className="bg-gradient-to-r from-white to-secondary-200 bg-clip-text text-2xl font-bold text-transparent sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-primary-200 sm:text-sm">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== LPT Achievement ===== */}
      <section
        id="lpt-achievement"
        className="relative mx-auto max-w-7xl scroll-mt-24 px-4 pb-20 sm:px-6 lg:px-8"
      >
        <div className="glass-card relative overflow-hidden rounded-[2rem] border-secondary-300/30 bg-gradient-to-br from-primary-800/80 via-primary-900/70 to-primary-950/90 p-8 shadow-2xl shadow-black/20 sm:p-12">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-secondary-400/15 blur-3xl" />
          <div className="relative mx-auto flex max-w-4xl flex-col items-center gap-8 text-center sm:flex-row sm:text-left">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-secondary-300/30 bg-secondary-400/15 text-secondary-300 shadow-lg shadow-secondary-500/10 sm:h-28 sm:w-28">
              <Award className="h-12 w-12 sm:h-14 sm:w-14" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-secondary-300">
                Colegio de Naujan achievement
              </p>
              <h2 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
                <span className="bg-gradient-to-r from-secondary-200 to-secondary-400 bg-clip-text text-transparent">
                  100%
                </span>{' '}
                LPT passing rate
              </h2>
              <p className="mt-3 max-w-2xl text-base text-primary-100 sm:text-lg">
                Celebrating the success of Colegio de Naujan’s Licensure Examination for
                Professional Teachers (LPT) passers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== TESDA TechVoc Offering ===== */}
      <section
        id="tesda-offerings"
        className="relative mx-auto max-w-7xl scroll-mt-24 px-4 pb-20 sm:px-6 lg:px-8"
      >
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <span className="glass-card mb-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-primary-100 sm:text-sm">
            <BookOpen className="h-3.5 w-3.5 text-secondary-300" /> TESDA &amp; LGU-Naujan scholarship
          </span>
          <h2 className="text-3xl font-bold sm:text-4xl">Train for a career in computer servicing</h2>
          <p className="mt-4 text-primary-100">
            Explore the Computer Systems Servicing NC II TechVoc program offered through Colegio de Naujan.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-card rounded-3xl p-6 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-secondary-300">
              Featured program
            </p>
            <h3 className="mt-2 text-2xl font-bold sm:text-3xl">Computer Systems Servicing (CSS) NC II</h3>
            <p className="mt-2 text-primary-100">280 training hours · 35 days</p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                'Free training',
                'Free assessment',
                '₱160 daily training allowance',
                'Up to ₱5,600 allowance for 35 days',
              ].map((benefit) => (
                <div key={benefit} className="flex items-start gap-2 rounded-2xl bg-white/5 p-3 text-sm text-primary-100">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary-300" />
                  {benefit}
                </div>
              ))}
            </div>

            <details className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4">
              <summary className="cursor-pointer font-semibold text-white marker:text-secondary-300">
                Eligibility and documentary requirements
              </summary>
              <div className="mt-4 grid gap-5 text-sm text-primary-100 sm:grid-cols-2">
                <div>
                  <h4 className="font-semibold text-secondary-200">Qualifications</h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5">
                    <li>18 years old or above and a bona fide Naujeño</li>
                    <li>Senior High School graduate, ALS passer, or college undergraduate (2nd year)</li>
                    <li>Unemployed, not enrolled, and not in another training program</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold text-secondary-200">Documents</h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5">
                    <li>Birth certificate (PSA/NSO/MCR)</li>
                    <li>Marriage contract (for married women)</li>
                    <li>High school card/Form 137 and certificate of good moral or honorable dismissal</li>
                    <li>Barangay residency and indigency certificates</li>
                    <li>2026 Community Tax Certificate (Cedula)</li>
                  </ul>
                  <p className="mt-2">Bring the original documents and two photocopies of each.</p>
                </div>
              </div>
            </details>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={`mailto:${CONTACT.email}`}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-secondary-300 to-secondary-500 px-5 py-2.5 text-sm font-semibold text-gray-900 transition-transform hover:scale-[1.03]"
              >
                <Mail className="h-4 w-4" /> Email for inquiries
              </a>
              <a
                href="tel:+639957213219"
                className="inline-flex items-center rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Call 0995-721-3219
              </a>
            </div>
          </div>

          <a
            href="/photos/tesda-techvoc-css-nc-ii.png"
            target="_blank"
            rel="noopener noreferrer"
            className="glass-card group overflow-hidden rounded-3xl p-2 transition-colors hover:border-secondary-400/40 sm:p-3"
            aria-label="View the TESDA CSS NC II program flyer full size"
          >
            <img
              src="/photos/tesda-techvoc-css-nc-ii.png"
              alt="Colegio de Naujan TESDA and LGU-Naujan scholarship flyer for Computer Systems Servicing NC II"
              className="h-full min-h-[280px] w-full rounded-2xl bg-primary-950/40 object-contain transition-transform duration-300 group-hover:scale-[1.01]"
              loading="lazy"
            />
          </a>
        </div>
      </section>

      {/* ===== Features ===== */}
      <section id="features" className="relative mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">Everything you need to enroll</h2>
          <p className="mt-4 text-primary-100">
            Built for students and school staff to make enrollment simple, transparent, and reliable.
          </p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="glass-card group rounded-3xl p-6 transition-all duration-300 hover:-translate-y-2 hover:border-secondary-400/40 hover:shadow-2xl hover:shadow-secondary-500/10"
            >
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary-400/15 text-secondary-300 transition-colors group-hover:bg-gradient-to-br group-hover:from-secondary-300 group-hover:to-secondary-500 group-hover:text-gray-900">
                <feature.icon className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm text-primary-100">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== How it works ===== */}
      <section id="how-it-works" className="relative mx-auto max-w-7xl scroll-mt-24 px-4 pb-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">How it works</h2>
          <p className="mt-4 text-primary-100">Get enrolled in three simple steps.</p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <div key={step.title} className="glass-card rounded-3xl p-8">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-secondary-300 to-secondary-500 text-lg font-bold text-gray-900">
                {index + 1}
              </div>
              <h3 className="text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-primary-100">{step.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-primary-700/60 to-primary-800/40 p-8 text-center shadow-xl shadow-black/10 backdrop-blur-sm sm:flex-row sm:justify-between sm:text-left">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 shrink-0 text-secondary-400" />
            <p className="text-lg font-semibold">Ready to begin your enrollment?</p>
          </div>
          <Link
            to={isLoggedIn ? dashboardPath : '/register'}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-secondary-300 to-secondary-500 px-6 py-3 text-base font-semibold text-gray-900 shadow-lg shadow-secondary-500/25 transition-transform hover:scale-[1.03]"
          >
            {isLoggedIn ? 'Go to Dashboard' : 'Get Started'} <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>

      {/* ===== News & Updates ===== */}
      <section id="news" className="relative mx-auto max-w-7xl scroll-mt-24 px-4 pb-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="glass-card mb-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-primary-100 sm:text-sm">
            <Newspaper className="h-3.5 w-3.5 text-secondary-300" /> News &amp; Updates
          </span>
          <h2 className="text-3xl font-bold sm:text-4xl">Latest from the campus</h2>
          <p className="mt-4 text-primary-100">Highlights and announcements from Colegio de Naujan.</p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {NEWS.map((item) => (
            <a
              key={item.title}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-card group flex flex-col rounded-3xl p-6 transition-all duration-300 hover:-translate-y-2 hover:border-secondary-400/40 hover:shadow-2xl hover:shadow-secondary-500/10 sm:p-8"
            >
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <span className="rounded-full bg-secondary-400/15 px-3 py-1 text-xs font-semibold text-secondary-300">
                  {item.tag}
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs text-primary-200">
                  <CalendarDays className="h-3.5 w-3.5" /> {item.date}
                </span>
              </div>
              <h3 className="text-lg font-semibold transition-colors group-hover:text-secondary-200 sm:text-xl">
                {item.title}
              </h3>
              <p className="mt-2 flex-1 text-sm text-primary-100">{item.description}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-secondary-300">
                Read more
                <ExternalLink className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </a>
          ))}
        </div>

        <div className="mt-8 text-center">
          <a
            href={CONTACT.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/15"
          >
            <Facebook className="h-4 w-4" /> See more on Facebook
          </a>
        </div>
      </section>

      {/* ===== Contact ===== */}
      <section id="contact" className="relative mx-auto max-w-7xl scroll-mt-24 px-4 pb-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="glass-card mb-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-primary-100 sm:text-sm">
            <MapPin className="h-3.5 w-3.5 text-secondary-300" /> Get in touch
          </span>
          <h2 className="text-3xl font-bold sm:text-4xl">Contact us</h2>
          <p className="mt-4 text-primary-100">
            Have questions about enrollment? Reach out to the office of the registrar.
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          {/* Details */}
          <div className="glass-card flex flex-col gap-5 rounded-3xl p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary-400/15 text-secondary-300">
                <Building2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-200">Institution</p>
                <p className="mt-0.5 font-semibold">Colegio de Naujan</p>
                <p className="text-sm text-primary-100">Local college · Free quality tertiary education</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary-400/15 text-secondary-300">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-200">Address</p>
                <p className="mt-0.5 text-sm text-primary-100">{CONTACT.address}</p>
              </div>
            </div>

            <a
              href={`mailto:${CONTACT.email}`}
              className="flex items-start gap-4 rounded-2xl transition-opacity hover:opacity-80"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary-400/15 text-secondary-300">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-200">Email</p>
                <p className="mt-0.5 text-sm text-primary-100">{CONTACT.email}</p>
              </div>
            </a>

            <a
              href={CONTACT.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 rounded-2xl transition-opacity hover:opacity-80"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary-400/15 text-secondary-300">
                <Facebook className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-200">Facebook</p>
                <p className="mt-0.5 text-sm text-primary-100">Colegio De Naujan — Official Page</p>
              </div>
            </a>
          </div>

          {/* Map */}
          <div className="glass-card overflow-hidden rounded-3xl p-2 sm:p-3">
            <iframe
              title="Colegio de Naujan location"
              src={`https://www.google.com/maps?q=${encodeURIComponent(CONTACT.mapsQuery)}&output=embed`}
              className="h-full min-h-[300px] w-full rounded-2xl"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>

      {/* ===== Footer ===== */}
      <footer className="relative border-t border-white/10 bg-primary-950/60 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="Colegio de Naujan"
              className="h-9 w-9 rounded-full border-2 border-secondary-400 object-cover"
            />
            <div>
              <p className="text-sm font-semibold">Colegio de Naujan</p>
              <p className="text-xs text-primary-200">{CONTACT.address}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <a
              href={`mailto:${CONTACT.email}`}
              className="inline-flex items-center gap-2 text-xs text-primary-200 transition-colors hover:text-white sm:text-sm"
            >
              <Mail className="h-4 w-4" /> {CONTACT.email}
            </a>
            <a
              href={CONTACT.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 text-primary-100 transition-colors hover:bg-white/10 hover:text-white"
            >
              <Facebook className="h-4 w-4" />
            </a>
          </div>
        </div>
        <div className="border-t border-white/10 px-4 py-4 text-center sm:px-6 lg:px-8">
          <p className="text-xs text-primary-200">
            © {new Date().getFullYear()} Colegio de Naujan. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}
