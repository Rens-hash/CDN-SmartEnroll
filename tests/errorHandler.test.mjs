import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { getUserFriendlyErrorMessage } from '../src/utils/errorHandler.ts'

test('academic year foreign-key errors explain how to resolve the problem', () => {
  const message = getUserFriendlyErrorMessage({
    code: '23503',
    message:
      'update or delete on table "academic_years" violates foreign key constraint "sections_academic_year_id_fkey"',
  })

  assert.match(message, /class schedules or enrollment records/i)
  assert.doesNotMatch(message, /foreign key|constraint|academic_years/i)
})

test('submission reference collisions do not expose database details', () => {
  const message = getUserFriendlyErrorMessage({
    code: '23505',
    message: 'duplicate key value violates unique constraint enrollment_applications_reference_number_key',
  })

  assert.match(message, /reference number conflicts/i)
  assert.doesNotMatch(message, /duplicate key|constraint|reference_number/i)
})

test('active academic year conflicts explain the one-active-year rule', () => {
  const message = getUserFriendlyErrorMessage({
    code: '23505',
    message: 'duplicate key value violates unique constraint academic_years_single_active_idx',
  })

  assert.match(message, /only one academic year can be active/i)
  assert.doesNotMatch(message, /duplicate key|constraint|academic_years/i)
})

test('unmapped database errors use the operation fallback', () => {
  const message = getUserFriendlyErrorMessage(
    { message: 'column "missing_field" does not exist' },
    'Could not save this item. Please try again.'
  )

  assert.equal(message, 'Could not save this item. Please try again.')
})

test('ordinary validation messages remain unchanged', () => {
  assert.equal(
    getUserFriendlyErrorMessage('Please enter a valid email address.'),
    'Please enter a valid email address.'
  )
})

test('reference numbers use a concurrency-safe yearly counter', () => {
  const migration = readFileSync(
    new URL('../database/migrations/011_fix_academic_years_and_reference_numbers.sql', import.meta.url),
    'utf8'
  )

  assert.match(migration, /ON CONFLICT \(year_code\) DO NOTHING/)
  assert.match(migration, /SET last_value = last_value \+ 1[\s\S]*?RETURNING last_value/)
  assert.doesNotMatch(migration, /COUNT\(\s*\*\s*\)\s*\+\s*1/i)
})
