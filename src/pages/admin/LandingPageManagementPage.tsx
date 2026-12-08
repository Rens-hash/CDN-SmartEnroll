import { useEffect, useState, type ChangeEvent, type FormEvent, type InputHTMLAttributes } from 'react'
import { ZodError } from 'zod'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { Alert } from '../../components/common/Alert'
import { Button } from '../../components/common/Button'
import { Card } from '../../components/common/Card'
import { Loading } from '../../components/common/Loading'
import {
  createLandingNews,
  deleteLandingNews,
  getAllLandingNews,
  getLandingPageContent,
  updateLandingNews,
  updateLandingPageContent,
  uploadLandingHeroImage,
} from '../../services/landingPageService'
import { DEFAULT_LANDING_PAGE_CONTENT } from '../../data/landingPageDefaults'
import type {
  LandingNewsInput,
  LandingNewsItem,
  LandingPageContent,
} from '../../types/landingPage'
import { Edit, Save, Trash2, Upload, X } from 'lucide-react'

const EMPTY_NEWS_FORM: LandingNewsInput = {
  tag: '',
  date: '',
  title: '',
  description: '',
  href: '',
  isPublished: false,
  sortOrder: 0,
}

interface TextFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  multiline?: boolean
  rows?: number
  helperText?: string
  required?: boolean
  type?: InputHTMLAttributes<HTMLInputElement>['type']
}

function TextField({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  helperText,
  required = true,
  type = 'text',
}: TextFieldProps) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>
      {multiline ? (
        <textarea
          className="input min-h-24 resize-y"
          rows={rows}
          value={value}
          required={required}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          className="input"
          type={type}
          value={value}
          required={required}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      {helperText && <span className="mt-1 block text-xs text-gray-500">{helperText}</span>}
    </label>
  )
}

interface ListFieldProps {
  label: string
  values: string[]
  onChange: (values: string[]) => void
  helperText?: string
}

function ListField({ label, values, onChange, helperText }: ListFieldProps) {
  return (
    <TextField
      label={label}
      value={values.join('\n')}
      multiline
      helperText={helperText || 'Enter one item per line.'}
      onChange={(value) =>
        onChange(value.split('\n').map((item) => item.trim()).filter(Boolean))
      }
    />
  )
}

interface HeroImagesFieldProps {
  values: string[]
  onChange: (values: string[]) => void
}

function HeroImagesField({ values, onChange }: HeroImagesFieldProps) {
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setUploading(true)
    setUploadError('')
    try {
      const url = await uploadLandingHeroImage(file)
      onChange([...values, url])
    } catch (uploadFailure) {
      setUploadError(errorMessage(uploadFailure))
    } finally {
      setUploading(false)
    }
  }

  const updateAt = (index: number, value: string) =>
    onChange(values.map((item, itemIndex) => (itemIndex === index ? value : item)))

  const removeAt = (index: number) =>
    onChange(values.filter((_, itemIndex) => itemIndex !== index))

  return (
    <div className="md:col-span-2">
      <span className="mb-1 block text-sm font-medium text-gray-700">
        Hero carousel photos
        <span className="ml-1 text-red-500">*</span>
      </span>
      <p className="mb-3 text-xs text-gray-500">
        These photos rotate in the homepage hero carousel. The first photo is shown first.
      </p>
      <div className="space-y-3">
        {values.map((value, index) => (
          <div
            key={`hero-image-${index}`}
            className="flex flex-col gap-3 rounded-lg border border-gray-200 p-3 sm:flex-row sm:items-start"
          >
            <div className="h-24 w-full max-w-[180px] shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
              {value ? (
                <img
                  src={value}
                  alt={`Hero photo ${index + 1} preview`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-gray-400">
                  No preview
                </div>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <input
                className="input"
                type="text"
                value={value}
                onChange={(event) => updateAt(index, event.target.value)}
                placeholder="/photos/… or https://…"
              />
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-gray-500">
                  {index === 0 ? 'First slide' : `Slide ${index + 1}`}
                </span>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  className="ml-auto"
                  onClick={() => removeAt(index)}
                  disabled={values.length <= 1 || uploading}
                  aria-label={`Remove hero photo ${index + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <label
          className={`inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 ${
            uploading ? 'opacity-60' : 'cursor-pointer'
          }`}
        >
          <Upload className="h-4 w-4" />
          {uploading ? 'Uploading…' : 'Add photo'}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
            disabled={uploading}
          />
        </label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...values, ''])}
          disabled={uploading || values.length >= 12}
        >
          Add by URL
        </Button>
        <span className="text-xs text-gray-500">
          JPG or PNG up to 5 MB · {values.length} of 12 slides
        </span>
      </div>
      {uploadError && <p className="mt-2 text-xs text-red-600">{uploadError}</p>}
    </div>
  )
}

const errorMessage = (error: unknown) => {
  if (error instanceof ZodError) {
    return error.issues
      .map((issue) => `${issue.path.join('.') || 'Content'}: ${issue.message}`)
      .join(' · ')
  }
  return error instanceof Error ? error.message : 'An unexpected error occurred.'
}

const toNewsInput = (item: LandingNewsItem): LandingNewsInput => ({
  tag: item.tag,
  date: item.date,
  title: item.title,
  description: item.description,
  href: item.href,
  isPublished: item.isPublished,
  sortOrder: item.sortOrder,
})

export default function LandingPageManagementPage() {
  const [activeTab, setActiveTab] = useState<'content' | 'news'>('content')
  const [content, setContent] = useState<LandingPageContent>(DEFAULT_LANDING_PAGE_CONTENT)
  const [news, setNews] = useState<LandingNewsItem[]>([])
  const [newsForm, setNewsForm] = useState<LandingNewsInput>(EMPTY_NEWS_FORM)
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadData = async () => {
    setLoading(true)
    setError('')
    try {
      const [savedContent, savedNews] = await Promise.all([
        getLandingPageContent(),
        getAllLandingNews(),
      ])
      setContent(savedContent)
      setNews(savedNews)
      setLoaded(true)
    } catch (loadError) {
      console.error('Failed to load landing page content:', loadError)
      setError(errorMessage(loadError))
      setLoaded(false)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const updateHero = (patch: Partial<LandingPageContent['hero']>) =>
    setContent((current) => ({ ...current, hero: { ...current.hero, ...patch } }))
  const updateLpt = (patch: Partial<LandingPageContent['lpt']>) =>
    setContent((current) => ({ ...current, lpt: { ...current.lpt, ...patch } }))
  const updateTesda = (patch: Partial<LandingPageContent['tesda']>) =>
    setContent((current) => ({ ...current, tesda: { ...current.tesda, ...patch } }))
  const updateFeatures = (patch: Partial<LandingPageContent['features']>) =>
    setContent((current) => ({
      ...current,
      features: { ...current.features, ...patch },
    }))
  const updateSteps = (patch: Partial<LandingPageContent['steps']>) =>
    setContent((current) => ({ ...current, steps: { ...current.steps, ...patch } }))
  const updateNewsSection = (patch: Partial<LandingPageContent['newsSection']>) =>
    setContent((current) => ({
      ...current,
      newsSection: { ...current.newsSection, ...patch },
    }))
  const updateContact = (patch: Partial<LandingPageContent['contact']>) =>
    setContent((current) => ({ ...current, contact: { ...current.contact, ...patch } }))

  const handleSaveContent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const savedContent = await updateLandingPageContent(content)
      setContent(savedContent)
      setSuccess('Landing page content saved.')
    } catch (saveError) {
      console.error('Failed to save landing page content:', saveError)
      setError(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  const handleSaveNews = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      const savedNews = editingNewsId
        ? await updateLandingNews(editingNewsId, newsForm)
        : await createLandingNews(newsForm)
      setNews((items) => {
        const updated = editingNewsId
          ? items.map((item) => (item.id === savedNews.id ? savedNews : item))
          : [...items, savedNews]
        return updated.sort((left, right) => left.sortOrder - right.sortOrder)
      })
      setNewsForm(EMPTY_NEWS_FORM)
      setEditingNewsId(null)
      setSuccess(editingNewsId ? 'News post updated.' : 'News post added.')
    } catch (saveError) {
      console.error('Failed to save landing page news:', saveError)
      setError(errorMessage(saveError))
    } finally {
      setSaving(false)
    }
  }

  const handleEditNews = (item: LandingNewsItem) => {
    setNewsForm(toNewsInput(item))
    setEditingNewsId(item.id)
    setError('')
    setSuccess('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDeleteNews = async (item: LandingNewsItem) => {
    if (!window.confirm(`Delete the news post "${item.title}"?`)) return
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await deleteLandingNews(item.id)
      setNews((items) => items.filter((newsItem) => newsItem.id !== item.id))
      if (editingNewsId === item.id) {
        setEditingNewsId(null)
        setNewsForm(EMPTY_NEWS_FORM)
      }
      setSuccess('News post deleted.')
    } catch (deleteError) {
      console.error('Failed to delete landing page news:', deleteError)
      setError(errorMessage(deleteError))
    } finally {
      setSaving(false)
    }
  }

  const resetNewsForm = () => {
    setNewsForm(EMPTY_NEWS_FORM)
    setEditingNewsId(null)
    setError('')
    setSuccess('')
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Landing Page Content</h2>
          <p className="mt-1 text-sm text-gray-600">
            Manage the public homepage, TESDA details, and campus news.
          </p>
        </div>

        {(error || success) && (
          <div className="fixed inset-x-4 top-20 z-[60] mx-auto max-w-3xl" aria-live="polite">
            {error ? (
              <Alert
                variant="error"
                message={error}
                onClose={() => setError('')}
                className="shadow-xl"
              />
            ) : (
              <Alert
                variant="success"
                message={success}
                onClose={() => setSuccess('')}
                className="shadow-xl"
              />
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Landing page management">
          {[
            { id: 'content' as const, label: 'Page Content' },
            { id: 'news' as const, label: 'News Posts' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => {
                setActiveTab(tab.id)
                setError('')
                setSuccess('')
              }}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="ml-auto"
            onClick={() => void loadData()}
            disabled={loading || saving}
          >
            Refresh
          </Button>
        </div>

        {loading ? (
          <Loading message="Loading landing page content..." />
        ) : !loaded ? (
          <Card>
            <p className="text-sm text-gray-600">
              Content could not be loaded. Check the database migration and your admin access, then try again.
            </p>
            <Button type="button" className="mt-4" onClick={() => void loadData()}>
              Try again
            </Button>
          </Card>
        ) : activeTab === 'content' ? (
          <form id="landing-page-content-form" className="space-y-6" onSubmit={handleSaveContent}>
            <Card title="Hero and campus photos">
              <div className="grid gap-4 md:grid-cols-2">
                <TextField
                  label="Announcement"
                  value={content.hero.announcement}
                  onChange={(value) => updateHero({ announcement: value })}
                />
                <TextField
                  label="Headline"
                  value={content.hero.titlePrefix}
                  onChange={(value) => updateHero({ titlePrefix: value })}
                />
                <TextField
                  label="Headline highlight"
                  value={content.hero.titleHighlight}
                  onChange={(value) => updateHero({ titleHighlight: value })}
                />
                <TextField
                  label="Hero description"
                  value={content.hero.description}
                  multiline
                  onChange={(value) => updateHero({ description: value })}
                />
                <HeroImagesField
                  values={content.hero.heroImages}
                  onChange={(heroImages) => updateHero({ heroImages })}
                />
              </div>
              <h4 className="mb-3 mt-6 font-semibold text-gray-800">Hero statistics</h4>
              <div className="grid gap-4 md:grid-cols-3">
                {content.hero.stats.map((stat, index) => (
                  <div key={`stat-${index}`} className="grid gap-3 rounded-lg border border-gray-200 p-4">
                    <TextField
                      label={`Stat ${index + 1} value`}
                      value={stat.value}
                      onChange={(value) =>
                        updateHero({
                          stats: content.hero.stats.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, value } : item
                          ),
                        })
                      }
                    />
                    <TextField
                      label={`Stat ${index + 1} label`}
                      value={stat.label}
                      onChange={(value) =>
                        updateHero({
                          stats: content.hero.stats.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, label: value } : item
                          ),
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </Card>

            <Card title="LPT achievement">
              <div className="grid gap-4 md:grid-cols-2">
                <TextField label="Eyebrow" value={content.lpt.eyebrow} onChange={(value) => updateLpt({ eyebrow: value })} />
                <TextField label="Pass rate" value={content.lpt.percentage} onChange={(value) => updateLpt({ percentage: value })} />
                <TextField label="Heading" value={content.lpt.heading} onChange={(value) => updateLpt({ heading: value })} />
                <TextField label="Description" value={content.lpt.description} multiline onChange={(value) => updateLpt({ description: value })} />
              </div>
            </Card>

            <Card title="TESDA / TechVoc offering">
              <div className="grid gap-4 md:grid-cols-2">
                <TextField label="Section label" value={content.tesda.eyebrow} onChange={(value) => updateTesda({ eyebrow: value })} />
                <TextField label="Section heading" value={content.tesda.heading} onChange={(value) => updateTesda({ heading: value })} />
                <TextField label="Introduction" value={content.tesda.description} multiline onChange={(value) => updateTesda({ description: value })} />
                <TextField label="Program name" value={content.tesda.programTitle} onChange={(value) => updateTesda({ programTitle: value })} />
                <TextField label="Duration" value={content.tesda.duration} onChange={(value) => updateTesda({ duration: value })} />
                <TextField label="Flyer image URL or public path" value={content.tesda.flyerImage} onChange={(value) => updateTesda({ flyerImage: value })} />
                <TextField label="Inquiry phone number" value={content.tesda.contactPhone} type="tel" onChange={(value) => updateTesda({ contactPhone: value })} />
                <TextField label="Document note" value={content.tesda.documentNote} onChange={(value) => updateTesda({ documentNote: value })} />
                <ListField label="Program benefits" values={content.tesda.benefits} onChange={(benefits) => updateTesda({ benefits })} />
                <ListField label="Eligibility requirements" values={content.tesda.qualifications} onChange={(qualifications) => updateTesda({ qualifications })} />
                <ListField label="Required documents" values={content.tesda.documents} onChange={(documents) => updateTesda({ documents })} />
              </div>
            </Card>

            <Card title="Features">
              <div className="grid gap-4 md:grid-cols-2">
                <TextField label="Section heading" value={content.features.heading} onChange={(value) => updateFeatures({ heading: value })} />
                <TextField label="Section description" value={content.features.description} multiline onChange={(value) => updateFeatures({ description: value })} />
                {content.features.items.map((feature, index) => (
                  <div key={`feature-${index}`} className="grid gap-3 rounded-lg border border-gray-200 p-4">
                    <TextField
                      label={`Feature ${index + 1} title`}
                      value={feature.title}
                      onChange={(value) =>
                        updateFeatures({
                          items: content.features.items.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, title: value } : item
                          ),
                        })
                      }
                    />
                    <TextField
                      label={`Feature ${index + 1} description`}
                      value={feature.description}
                      multiline
                      onChange={(value) =>
                        updateFeatures({
                          items: content.features.items.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, description: value } : item
                          ),
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </Card>

            <Card title="Enrollment steps and call to action">
              <div className="grid gap-4 md:grid-cols-2">
                <TextField label="Section heading" value={content.steps.heading} onChange={(value) => updateSteps({ heading: value })} />
                <TextField label="Section description" value={content.steps.description} onChange={(value) => updateSteps({ description: value })} />
                <TextField label="Enrollment call to action" value={content.steps.callToAction} onChange={(value) => updateSteps({ callToAction: value })} />
                {content.steps.items.map((step, index) => (
                  <div key={`step-${index}`} className="grid gap-3 rounded-lg border border-gray-200 p-4">
                    <TextField
                      label={`Step ${index + 1} title`}
                      value={step.title}
                      onChange={(value) =>
                        updateSteps({
                          items: content.steps.items.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, title: value } : item
                          ),
                        })
                      }
                    />
                    <TextField
                      label={`Step ${index + 1} description`}
                      value={step.description}
                      multiline
                      onChange={(value) =>
                        updateSteps({
                          items: content.steps.items.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, description: value } : item
                          ),
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </Card>

            <Card title="News section and contact information">
              <div className="grid gap-4 md:grid-cols-2">
                <TextField label="News label" value={content.newsSection.eyebrow} onChange={(value) => updateNewsSection({ eyebrow: value })} />
                <TextField label="News heading" value={content.newsSection.heading} onChange={(value) => updateNewsSection({ heading: value })} />
                <TextField label="News description" value={content.newsSection.description} multiline onChange={(value) => updateNewsSection({ description: value })} />
                <TextField label="Facebook button label" value={content.newsSection.facebookLabel} onChange={(value) => updateNewsSection({ facebookLabel: value })} />
                <TextField label="Institution name" value={content.contact.institution} onChange={(value) => updateContact({ institution: value })} />
                <TextField label="Institution tagline" value={content.contact.tagline} onChange={(value) => updateContact({ tagline: value })} />
                <TextField label="Contact heading" value={content.contact.heading} onChange={(value) => updateContact({ heading: value })} />
                <TextField label="Contact introduction" value={content.contact.description} multiline onChange={(value) => updateContact({ description: value })} />
                <TextField label="Address" value={content.contact.address} onChange={(value) => updateContact({ address: value })} />
                <TextField label="Email" value={content.contact.email} type="email" onChange={(value) => updateContact({ email: value })} />
                <TextField label="Facebook page URL" value={content.contact.facebook} type="url" onChange={(value) => updateContact({ facebook: value })} />
                <TextField label="Map search location" value={content.contact.mapsQuery} onChange={(value) => updateContact({ mapsQuery: value })} />
              </div>
            </Card>
          </form>
        ) : (
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <Card title={editingNewsId ? 'Edit news post' : 'Add a news post'}>
              <form className="space-y-4" onSubmit={handleSaveNews}>
                <TextField
                  label="Category / tag"
                  value={newsForm.tag}
                  onChange={(value) => setNewsForm((current) => ({ ...current, tag: value }))}
                />
                <TextField
                  label="Display date"
                  value={newsForm.date}
                  helperText="For example: April 29, 2026"
                  onChange={(value) => setNewsForm((current) => ({ ...current, date: value }))}
                />
                <TextField
                  label="Title"
                  value={newsForm.title}
                  onChange={(value) => setNewsForm((current) => ({ ...current, title: value }))}
                />
                <TextField
                  label="Description"
                  value={newsForm.description}
                  multiline
                  onChange={(value) => setNewsForm((current) => ({ ...current, description: value }))}
                />
                <TextField
                  label="Article URL (https://)"
                  value={newsForm.href}
                  type="url"
                  onChange={(value) => setNewsForm((current) => ({ ...current, href: value }))}
                />
                <TextField
                  label="Display order"
                  value={String(newsForm.sortOrder)}
                  type="number"
                  onChange={(value) =>
                    setNewsForm((current) => ({
                      ...current,
                      sortOrder: value === '' ? 0 : Number(value),
                    }))
                  }
                />
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <input
                    type="checkbox"
                    checked={newsForm.isPublished}
                    onChange={(event) =>
                      setNewsForm((current) => ({ ...current, isPublished: event.target.checked }))
                    }
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  Publish this post on the landing page
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving…' : editingNewsId ? 'Update Post' : 'Add Post'}
                  </Button>
                  {editingNewsId && (
                    <Button type="button" variant="outline" onClick={resetNewsForm} disabled={saving}>
                      <X className="mr-2 h-4 w-4" /> Cancel
                    </Button>
                  )}
                </div>
              </form>
            </Card>

            <Card title="News posts">
              {news.length === 0 ? (
                <p className="text-sm text-gray-600">No news posts have been added.</p>
              ) : (
                <div className="space-y-3">
                  {news.map((item) => (
                    <article key={item.id} className="rounded-xl border border-gray-200 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold uppercase tracking-wide text-primary-600">
                              {item.tag}
                            </span>
                            <span className="text-xs text-gray-500">{item.date}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                item.isPublished
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {item.isPublished ? 'Published' : 'Draft'}
                            </span>
                          </div>
                          <h3 className="font-semibold text-gray-900">{item.title}</h3>
                          <p className="mt-1 text-sm text-gray-600">{item.description}</p>
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 block break-all text-xs text-primary-600 underline"
                          >
                            {item.href}
                          </a>
                        </div>
                        <div className="flex shrink-0 gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditNews(item)}
                            disabled={saving}
                            aria-label={`Edit ${item.title}`}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            onClick={() => void handleDeleteNews(item)}
                            disabled={saving}
                            aria-label={`Delete ${item.title}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}

        {loaded && !loading && activeTab === 'content' && (
          <Button
            type="submit"
            form="landing-page-content-form"
            icon={Save}
            className="fixed bottom-4 right-4 z-50 shadow-xl sm:bottom-6 sm:right-6"
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save Page Content'}
          </Button>
        )}

      </div>
    </AdminLayout>
  )
}
