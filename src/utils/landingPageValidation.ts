import { z } from 'zod'
import type { LandingNewsInput, LandingPageContent } from '../types/landingPage'

const text = (max = 500) => z.string().trim().min(1, 'This field is required').max(max)
const textList = z.array(text(1000)).min(1).max(12)

const isHttpUrl = (value: string) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

const isGoogleMapsEmbedUrl = (value: string) => {
  try {
    const url = new URL(value)
    return url.origin === 'https://www.google.com' && url.pathname === '/maps/embed'
  } catch {
    return false
  }
}

export const landingPageContentSchema: z.ZodType<LandingPageContent> = z.object({
  hero: z.object({
    announcement: text(),
    titlePrefix: text(),
    titleHighlight: text(),
    description: text(1200),
    streetViewEmbedUrl: z
      .string()
      .trim()
      .url()
      .refine(isGoogleMapsEmbedUrl, 'Use a Google Maps embed URL'),
    stats: z.array(z.object({ value: text(80), label: text(120) })).min(1).max(4),
  }),
  lpt: z.object({
    eyebrow: text(120),
    percentage: text(40),
    heading: text(120),
    description: text(1200),
  }),
  tesda: z.object({
    eyebrow: text(160),
    heading: text(200),
    description: text(1200),
    programTitle: text(200),
    duration: text(160),
    benefits: textList,
    qualifications: textList,
    documents: textList,
    documentNote: text(500),
    flyerImage: text(500).refine(
      (value) => (value.startsWith('/') && !value.startsWith('//')) || isHttpUrl(value),
      'Use a local path or an HTTP(S) image URL'
    ),
    contactPhone: text(80),
  }),
  features: z.object({
    heading: text(200),
    description: text(1200),
    items: z
      .array(
        z.object({
          icon: z.enum(['clipboard', 'book', 'shield', 'graduation']),
          title: text(160),
          description: text(1000),
        })
      )
      .min(1)
      .max(8),
  }),
  steps: z.object({
    heading: text(200),
    description: text(1000),
    items: z.array(z.object({ title: text(160), description: text(1000) })).min(1).max(8),
    callToAction: text(200),
  }),
  newsSection: z.object({
    eyebrow: text(120),
    heading: text(200),
    description: text(1000),
    facebookLabel: text(120),
  }),
  contact: z.object({
    institution: text(200),
    tagline: text(300),
    heading: text(200),
    description: text(1000),
    address: text(500),
    email: z.string().trim().email(),
    facebook: z.string().trim().url().refine(isHttpUrl, 'Use an HTTP(S) URL'),
    mapsQuery: text(300),
  }),
})

export const landingNewsInputSchema: z.ZodType<LandingNewsInput> = z.object({
  tag: text(80),
  date: text(80),
  title: text(240),
  description: text(1500),
  href: z.string().trim().url().refine(isHttpUrl, 'Use an HTTP(S) URL'),
  isPublished: z.boolean(),
  sortOrder: z.number().int().min(0),
})
