import { supabase } from '../lib/supabase'
import { landingNewsInputSchema, landingPageContentSchema } from '../utils/landingPageValidation'
import type {
  LandingNewsInput,
  LandingNewsItem,
  LandingPageContent,
} from '../types/landingPage'

const readNewsRow = (row: Record<string, unknown>): LandingNewsItem => ({
  id: String(row.id),
  tag: String(row.tag),
  date: String(row.display_date),
  title: String(row.title),
  description: String(row.description),
  href: String(row.href),
  isPublished: Boolean(row.is_published),
  sortOrder: Number(row.sort_order),
})

const toNewsRow = (input: LandingNewsInput) => {
  const parsed = landingNewsInputSchema.parse(input)
  return {
    tag: parsed.tag,
    display_date: parsed.date,
    title: parsed.title,
    description: parsed.description,
    href: parsed.href,
    is_published: parsed.isPublished,
    sort_order: parsed.sortOrder,
  }
}

/**
 * Upload a hero background photo to the public landing-assets bucket and
 * return its public URL.
 */
export const uploadLandingHeroImage = async (file: File): Promise<string> => {
  const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const fileName = `hero/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`

  const { error } = await supabase.storage
    .from('landing-assets')
    .upload(fileName, file, { cacheControl: '3600', upsert: false })

  if (error) throw error

  const { data } = supabase.storage.from('landing-assets').getPublicUrl(fileName)
  return data.publicUrl
}

export const getLandingPageContent = async (): Promise<LandingPageContent> => {
  const { data, error } = await supabase
    .from('landing_page_content')
    .select('content')
    .eq('id', 1)
    .single()

  if (error) throw error
  return landingPageContentSchema.parse(data.content)
}

export const updateLandingPageContent = async (content: LandingPageContent) => {
  const validatedContent = landingPageContentSchema.parse(content)
  const { data, error } = await supabase
    .from('landing_page_content')
    .update({ content: validatedContent, updated_at: new Date().toISOString() })
    .eq('id', 1)
    .select('content')
    .single()

  if (error) throw error
  return landingPageContentSchema.parse(data.content)
}

export const getPublishedLandingNews = async (): Promise<LandingNewsItem[]> => {
  const { data, error } = await supabase
    .from('landing_page_news')
    .select('*')
    .eq('is_published', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data || []).map((row) => readNewsRow(row))
}

export const getAllLandingNews = async (): Promise<LandingNewsItem[]> => {
  const { data, error } = await supabase
    .from('landing_page_news')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data || []).map((row) => readNewsRow(row))
}

export const createLandingNews = async (input: LandingNewsInput) => {
  const { data, error } = await supabase
    .from('landing_page_news')
    .insert(toNewsRow(input))
    .select('*')
    .single()

  if (error) throw error
  return readNewsRow(data)
}

export const updateLandingNews = async (id: string, input: LandingNewsInput) => {
  const { data, error } = await supabase
    .from('landing_page_news')
    .update({ ...toNewsRow(input), updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single()

  if (error) throw error
  return readNewsRow(data)
}

export const deleteLandingNews = async (id: string) => {
  const { error } = await supabase.from('landing_page_news').delete().eq('id', id)
  if (error) throw error
}
