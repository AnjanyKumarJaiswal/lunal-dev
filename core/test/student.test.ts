import assert from 'node:assert/strict'
import { test } from 'vitest'
import { schoolOf } from '../src/lib/school-domains.ts'
import { isStudent } from '../src/services/billing-service.ts'
import { documentType, normalizeEmail, yearFrom } from '../src/services/student-service.ts'

test('a school address is known by its domain, a department by its school', () => {
  assert.deepEqual(schoolOf('Ada@Stanford.edu'), { domain: 'stanford.edu', name: 'Stanford University' })
  assert.equal(schoolOf('ada@cs.ox.ac.uk')?.name, 'University of Oxford')
  assert.equal(schoolOf('ada@iitd.ac.in')?.name, 'Indian Institute of Technology, Delhi')
})

test('other addresses, lookalikes and blocked domains are not schools', () => {
  for (const email of [
    'ada@gmail.com',
    'ada@stanford.edu.evil.com',
    'ada@notstanford.com',
    'ada@mdx.ac',
    'ada@x.itstep.academy',
    'ada',
    '',
  ]) {
    assert.equal(schoolOf(email), null, email)
  }
})

test('one mailbox has one spelling', () => {
  assert.equal(normalizeEmail(' Ada+2@Stanford.EDU '), 'ada@stanford.edu')
})

test('a file’s bytes decide its type', () => {
  const bytes = (text: string) => new Uint8Array(Buffer.from(text, 'latin1'))
  assert.equal(documentType(bytes('\x89PNG\r\n'))?.ext, 'png')
  assert.equal(documentType(bytes('\xff\xd8\xff\xe0'))?.ext, 'jpg')
  assert.equal(documentType(bytes('RIFF\0\0\0\0WEBPVP8 '))?.ext, 'webp')
  assert.equal(documentType(bytes('%PDF-1.7'))?.ext, 'pdf')
  assert.equal(documentType(bytes('<html><script>')), null)
  assert.equal(documentType(new Uint8Array()), null)
})

test('a free year runs from today, or from the end of the one they have', () => {
  const now = new Date('2026-12-24T10:00:00Z')
  assert.equal(yearFrom(now, null).toISOString(), '2027-12-24T10:00:00.000Z')
  assert.equal(yearFrom(now, new Date('2026-01-01T00:00:00Z')).toISOString(), '2027-12-24T10:00:00.000Z')
  assert.equal(yearFrom(now, new Date('2027-01-10T00:00:00Z')).toISOString(), '2028-01-10T00:00:00.000Z')
})

test('the plan ends with the year', () => {
  const now = new Date('2026-12-24T10:00:00Z')
  assert.equal(isStudent({ studentUntil: null }, now), false)
  assert.equal(isStudent({ studentUntil: new Date('2026-12-24T09:59:59Z') }, now), false)
  assert.equal(isStudent({ studentUntil: new Date('2027-12-24T10:00:00Z') }, now), true)
})
