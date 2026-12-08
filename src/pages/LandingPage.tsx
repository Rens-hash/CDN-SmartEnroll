import { useEffect, useState } from 'react'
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
import { DEFAULT_LANDING_NEWS, DEFAULT_LANDING_PAGE_CONTENT } from '../data/landingPageDefaults'
import { isSupabaseConfigured } from '../lib/supabase'
import { getLandingPageContent, getPublishedLandingNews } from '../services/landingPageService'

const FEATURE_ICONS = {
  clipboard: ClipboardList,
  book: BookOpen,
  shield: ShieldCheck,
  graduation: GraduationCap,
}

export default function LandingPage() {
  const { user, role } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [content, setContent] = useState(DEFAULT_LANDING_PAGE_CONTENT)
  const [news, setNews] = useState(DEFAULT_LANDING_NEWS)
  const [contentLoadError, setContentLoadError] = useState(false)
  const [activeHero, setActiveHero] = useState(0)
  const heroImages = content.hero.heroImages

  const isLoggedIn = Boolean(user && role)
  const dashboardPath = role === 'student' ? '/student/dashboard' : '/admin/dashboard'

  useEffect(() => {
    if (!isSupabaseConfigured) return

    let cancelled = false
    void Promise.allSettled([getLandingPageContent(), getPublishedLandingNews()]).then(
      ([contentResult, newsResult]) => {
        if (cancelled) return

        if (contentResult.status === 'fulfilled') {
          setContent(contentResult.value)
        } else {
          console.error('Failed to load public landing page content:', contentResult.reason)
          setContentLoadError(true)
        }

        if (newsResult.status === 'fulfilled') {
          setNews(newsResult.value)
        } else {
          console.error('Failed to load public landing page news:', newsResult.reason)
          setContentLoadError(true)
        }
      }
    )

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setActiveHero(0)
  }, [heroImages.length])

  useEffect(() => {
    if (heroImages.length <= 1) return
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return

    const timer = window.setInterval(() => {
      setActiveHero((index) => (index + 1) % heroImages.length)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [heroImages.length])

  useEffect(() => {
    const cards = document.querySelectorAll<HTMLElement>('.scroll-reveal')
    if (!('IntersectionObserver' in window)) {
      cards.forEach((card) => card.classList.add('is-visible'))
      return
    }

    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-visible')
          currentObserver.unobserve(entry.target)
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    )

    cards.forEach((card) => observer.observe(card))
    return () => observer.disconnect()
  }, [content, news])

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
      <AnimatedBackground className="landing-background" />

      {contentLoadError && (
        <div
          role="alert"
          className="fixed inset-x-4 top-24 z-40 mx-auto max-w-3xl rounded-xl border border-amber-300/30 bg-primary-950/95 p-3 text-center text-sm text-amber-100 shadow-lg"
        >
          Some landing page information could not be refreshed. Showing the saved default content.
        </div>
      )}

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
      <section className="relative mx-auto flex min-h-screen max-w-7xl flex-col items-center justify-center px-4 pt-28 pb-4 text-center sm:px-6 sm:pb-16 lg:items-end lg:text-right lg:px-8">
        <div
          className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-screen -translate-x-1/2 overflow-hidden sm:block"
          aria-hidden="true"
        >
          {heroImages.map((image, index) => (
            <img
              key={`${image}-${index}`}
              src={image}
              alt=""
              className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-1000 ease-out ${
                index === activeHero ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-l from-primary-950/85 via-primary-950/40 to-transparent" />
        </div>

        <span className="reveal mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-primary-100 backdrop-blur-sm sm:text-sm">
          <Sparkles className="h-3.5 w-3.5 text-secondary-300" />
          {content.hero.announcement}
        </span>

        <h1
          className="reveal max-w-4xl text-4xl font-extrabold leading-[1.1] tracking-tight drop-shadow-sm sm:text-5xl lg:text-7xl"
          style={{ animationDelay: '0.1s' }}
        >
          {content.hero.titlePrefix}{' '}
          <span className="bg-gradient-to-r from-secondary-200 via-secondary-400 to-secondary-500 bg-clip-text text-transparent">
            {content.hero.titleHighlight}
          </span>
        </h1>

        <p
          className="reveal mt-6 max-w-2xl text-base text-primary-100 sm:text-lg"
          style={{ animationDelay: '0.2s' }}
        >
          {content.hero.description}
        </p>

        <div
          className="reveal mt-10 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row sm:gap-4 lg:items-end lg:justify-end"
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
          {content.hero.stats.map((stat) => (
            <div key={stat.label} className="scroll-reveal glass-card rounded-2xl p-4 sm:p-5">
              <p className="bg-gradient-to-r from-white to-secondary-200 bg-clip-text text-2xl font-bold text-transparent sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1 text-xs text-primary-200 sm:text-sm">{stat.label}</p>
            </div>
          ))}
        </div>

        <div
          className="relative z-10 mt-8 h-[40svh] min-h-60 w-full max-w-4xl sm:hidden"
          aria-hidden="true"
        >
          {heroImages.map((image, index) => (
            <img
              key={`mobile-${image}-${index}`}
              src={image}
              alt=""
              className={`absolute inset-0 h-full w-full object-contain object-[center_20%] transition-opacity duration-300 ease-out ${
                index === activeHero ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}
        </div>

        {heroImages.length > 1 && (
          <div className="relative z-10 mt-3 flex items-center justify-center gap-2 sm:mt-10">
            {heroImages.map((_, index) => (
              <button
                key={`hero-dot-${index}`}
                type="button"
                aria-label={`Show campus photo ${index + 1}`}
                aria-current={index === activeHero}
                onClick={() => setActiveHero(index)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  index === activeHero
                    ? 'w-8 bg-secondary-300'
                    : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        )}
      </section>

      {/* ===== LPT Achievement ===== */}
      <section
        id="lpt-achievement"
        className="relative mx-auto max-w-7xl scroll-mt-24 px-4 pt-4 pb-20 sm:px-6 sm:pt-16 lg:px-8"
      >
        <div className="scroll-reveal glass-card relative overflow-hidden rounded-[2rem] border-secondary-300/30 bg-gradient-to-br from-primary-800/80 via-primary-900/70 to-primary-950/90 p-8 shadow-2xl shadow-black/20 sm:p-12">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-secondary-400/15 blur-3xl" />
          <div className="relative mx-auto flex max-w-4xl flex-col items-center gap-8 text-center sm:flex-row sm:text-left">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl border border-secondary-300/30 bg-secondary-400/15 text-secondary-300 shadow-lg shadow-secondary-500/10 sm:h-28 sm:w-28">
              <Award className="h-12 w-12 sm:h-14 sm:w-14" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-secondary-300">
                {content.lpt.eyebrow}
              </p>
              <h2 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">
                <span className="bg-gradient-to-r from-secondary-200 to-secondary-400 bg-clip-text text-transparent">
                  {content.lpt.percentage}
                </span>{' '}
                {content.lpt.heading}
              </h2>
              <p className="mt-3 max-w-2xl text-base text-primary-100 sm:text-lg">
                {content.lpt.description}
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
            <BookOpen className="h-3.5 w-3.5 text-secondary-300" /> {content.tesda.eyebrow}
          </span>
          <h2 className="text-3xl font-bold sm:text-4xl">{content.tesda.heading}</h2>
          <p className="mt-4 text-primary-100">
            {content.tesda.description}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="scroll-reveal glass-card rounded-3xl p-6 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-secondary-300">
              Featured program
            </p>
            <h3 className="mt-2 text-2xl font-bold sm:text-3xl">{content.tesda.programTitle}</h3>
            <p className="mt-2 text-primary-100">{content.tesda.duration}</p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {content.tesda.benefits.map((benefit, index) => (
                <div key={index} className="flex items-start gap-2 rounded-2xl bg-white/5 p-3 text-sm text-primary-100">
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
                    {content.tesda.qualifications.map((qualification, index) => (
                      <li key={index}>{qualification}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold text-secondary-200">Documents</h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5">
                    {content.tesda.documents.map((document, index) => (
                      <li key={index}>{document}</li>
                    ))}
                  </ul>
                  <p className="mt-2">{content.tesda.documentNote}</p>
                </div>
              </div>
            </details>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={`mailto:${content.contact.email}`}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-secondary-300 to-secondary-500 px-5 py-2.5 text-sm font-semibold text-gray-900 transition-transform hover:scale-[1.03]"
              >
                <Mail className="h-4 w-4" /> Email for inquiries
              </a>
              <a
                href={`tel:${content.tesda.contactPhone.replace(/[^\d+]/g, '')}`}
                className="inline-flex items-center rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Call {content.tesda.contactPhone}
              </a>
            </div>
          </div>

          <a
            href={content.tesda.flyerImage}
            target="_blank"
            rel="noopener noreferrer"
            className="scroll-reveal glass-card group overflow-hidden rounded-3xl p-2 transition-colors hover:border-secondary-400/40 sm:p-3"
            aria-label="View the TESDA CSS NC II program flyer full size"
          >
            <img
              src={content.tesda.flyerImage}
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
          <h2 className="text-3xl font-bold sm:text-4xl">{content.features.heading}</h2>
          <p className="mt-4 text-primary-100">{content.features.description}</p>
        </div>

        <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {content.features.items.map((feature, index) => {
            const FeatureIcon = FEATURE_ICONS[feature.icon]
            return (
              <div
                key={index}
                className="scroll-reveal glass-card group rounded-3xl p-6 transition-all duration-300 hover:-translate-y-2 hover:border-secondary-400/40 hover:shadow-2xl hover:shadow-secondary-500/10"
              >
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary-400/15 text-secondary-300 transition-colors group-hover:bg-gradient-to-br group-hover:from-secondary-300 group-hover:to-secondary-500 group-hover:text-gray-900">
                  <FeatureIcon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-semibold">{feature.title}</h3>
                <p className="mt-2 text-sm text-primary-100">{feature.description}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* ===== How it works ===== */}
      <section id="how-it-works" className="relative mx-auto max-w-7xl scroll-mt-24 px-4 pb-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">{content.steps.heading}</h2>
          <p className="mt-4 text-primary-100">{content.steps.description}</p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {content.steps.items.map((step, index) => (
            <div key={index} className="scroll-reveal glass-card rounded-3xl p-8">
              <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-secondary-300 to-secondary-500 text-lg font-bold text-gray-900">
                {index + 1}
              </div>
              <h3 className="text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-primary-100">{step.description}</p>
            </div>
          ))}
        </div>

        <div className="scroll-reveal mt-16 flex flex-col items-center justify-center gap-4 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-primary-700/60 to-primary-800/40 p-8 text-center shadow-xl shadow-black/10 backdrop-blur-sm sm:flex-row sm:justify-between sm:text-left">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 shrink-0 text-secondary-400" />
            <p className="text-lg font-semibold">{content.steps.callToAction}</p>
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
            <Newspaper className="h-3.5 w-3.5 text-secondary-300" /> {content.newsSection.eyebrow}
          </span>
          <h2 className="text-3xl font-bold sm:text-4xl">{content.newsSection.heading}</h2>
          <p className="mt-4 text-primary-100">{content.newsSection.description}</p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-2">
          {news.map((item) => (
            <a
              key={item.id}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              className="scroll-reveal glass-card group flex flex-col rounded-3xl p-6 transition-all duration-300 hover:-translate-y-2 hover:border-secondary-400/40 hover:shadow-2xl hover:shadow-secondary-500/10 sm:p-8"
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
          {news.length === 0 && (
            <p className="text-center text-sm text-primary-100 md:col-span-2">
              No news posts are available right now.
            </p>
          )}
        </div>

        <div className="mt-8 text-center">
          <a
            href={content.contact.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/15"
          >
            <Facebook className="h-4 w-4" /> {content.newsSection.facebookLabel}
          </a>
        </div>
      </section>

      {/* ===== Contact ===== */}
      <section id="contact" className="relative mx-auto max-w-7xl scroll-mt-24 px-4 pb-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="glass-card mb-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-primary-100 sm:text-sm">
            <MapPin className="h-3.5 w-3.5 text-secondary-300" /> Get in touch
          </span>
          <h2 className="text-3xl font-bold sm:text-4xl">{content.contact.heading}</h2>
          <p className="mt-4 text-primary-100">
            {content.contact.description}
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          {/* Details */}
          <div className="scroll-reveal glass-card flex flex-col gap-5 rounded-3xl p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary-400/15 text-secondary-300">
                <Building2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-200">Institution</p>
                <p className="mt-0.5 font-semibold">{content.contact.institution}</p>
                <p className="text-sm text-primary-100">{content.contact.tagline}</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary-400/15 text-secondary-300">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-200">Address</p>
                <p className="mt-0.5 text-sm text-primary-100">{content.contact.address}</p>
              </div>
            </div>

            <a
              href={`mailto:${content.contact.email}`}
              className="flex items-start gap-4 rounded-2xl transition-opacity hover:opacity-80"
            >
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-secondary-400/15 text-secondary-300">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-200">Email</p>
                <p className="mt-0.5 text-sm text-primary-100">{content.contact.email}</p>
              </div>
            </a>

            <a
              href={content.contact.facebook}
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
          <div className="scroll-reveal glass-card overflow-hidden rounded-3xl p-2 sm:p-3">
            <iframe
              title="Colegio de Naujan location"
              src={`https://www.google.com/maps?q=${encodeURIComponent(content.contact.mapsQuery)}&output=embed`}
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
              alt={content.contact.institution}
              className="h-9 w-9 rounded-full border-2 border-secondary-400 object-cover"
            />
            <div>
              <p className="text-sm font-semibold">{content.contact.institution}</p>
              <p className="text-xs text-primary-200">{content.contact.address}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <a
              href={`mailto:${content.contact.email}`}
              className="inline-flex items-center gap-2 text-xs text-primary-200 transition-colors hover:text-white sm:text-sm"
            >
              <Mail className="h-4 w-4" /> {content.contact.email}
            </a>
            <a
              href={content.contact.facebook}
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
