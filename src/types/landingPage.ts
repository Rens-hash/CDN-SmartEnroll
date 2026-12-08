export type LandingFeatureIcon = 'clipboard' | 'book' | 'shield' | 'graduation'

export interface LandingPageContent {
  hero: {
    announcement: string
    titlePrefix: string
    titleHighlight: string
    description: string
    streetViewEmbedUrl: string
    stats: Array<{ value: string; label: string }>
  }
  lpt: {
    eyebrow: string
    percentage: string
    heading: string
    description: string
  }
  tesda: {
    eyebrow: string
    heading: string
    description: string
    programTitle: string
    duration: string
    benefits: string[]
    qualifications: string[]
    documents: string[]
    documentNote: string
    flyerImage: string
    contactPhone: string
  }
  features: {
    heading: string
    description: string
    items: Array<{
      icon: LandingFeatureIcon
      title: string
      description: string
    }>
  }
  steps: {
    heading: string
    description: string
    items: Array<{ title: string; description: string }>
    callToAction: string
  }
  newsSection: {
    eyebrow: string
    heading: string
    description: string
    facebookLabel: string
  }
  contact: {
    institution: string
    tagline: string
    heading: string
    description: string
    address: string
    email: string
    facebook: string
    mapsQuery: string
  }
}

export interface LandingNewsItem {
  id: string
  tag: string
  date: string
  title: string
  description: string
  href: string
  isPublished: boolean
  sortOrder: number
}

export type LandingNewsInput = Omit<LandingNewsItem, 'id'>
