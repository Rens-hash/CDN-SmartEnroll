import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { DEFAULT_LANDING_PAGE_CONTENT } from '../src/data/landingPageDefaults.ts'
import {
  landingNewsInputSchema,
  landingPageContentSchema,
} from '../src/utils/landingPageValidation.ts'

test('default landing content matches the seeded database content and schema', () => {
  const migration = readFileSync(
    new URL('../supabase/migrations/20261208000001_landing_page_content.sql', import.meta.url),
    'utf8'
  )
  const seed = migration.match(/\$content\$([\s\S]*?)\$content\$::JSONB/)

  assert.ok(seed, 'migration contains the landing content seed')
  assert.deepEqual(JSON.parse(seed[1]), DEFAULT_LANDING_PAGE_CONTENT)
  assert.deepEqual(landingPageContentSchema.parse(DEFAULT_LANDING_PAGE_CONTENT), DEFAULT_LANDING_PAGE_CONTENT)
})

test('landing content rejects non-Google Maps Street View URLs', () => {
  const invalidContent = {
    ...DEFAULT_LANDING_PAGE_CONTENT,
    hero: {
      ...DEFAULT_LANDING_PAGE_CONTENT.hero,
      streetViewEmbedUrl: 'https://example.com/iframe',
    },
  }

  assert.equal(landingPageContentSchema.safeParse(invalidContent).success, false)
})

test('news posts require a safe web URL', () => {
  const newsPost = {
    tag: 'Update',
    date: 'December 8, 2026',
    title: 'Campus update',
    description: 'A new campus update.',
    href: 'https://example.com/news',
    isPublished: true,
    sortOrder: 0,
  }

  assert.equal(landingNewsInputSchema.safeParse(newsPost).success, true)
  assert.equal(
    landingNewsInputSchema.safeParse({ ...newsPost, href: 'javascript:alert(1)' }).success,
    false
  )
})
