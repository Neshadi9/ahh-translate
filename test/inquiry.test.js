import { test } from 'node:test'
import assert from 'node:assert/strict'
import { onRequest } from '../functions/api/inquiry.js'

const fields = {
  name: 'Test Visitor', email: 'demo@example.org', service: 'Document translation',
  languages: 'English to Amharic', brief: 'እንኳን ደህና መጡ። & more',
}
const origin = 'https://example.org'
function submit(overrides = {}, options = {}) {
  const body = new URLSearchParams({ ...fields, ...overrides }).toString()
  const request = new Request(origin + '/api/inquiry', {
    method: 'POST', body,
    headers: {
      Origin: options.origin || origin, Accept: options.accept || 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      'Content-Length': String(Buffer.byteLength(body)),
    },
  })
  return onRequest({ request, env: options.env || { FORMSPREE_FORM_ID: 'testid' } })
}

test('forwards only validated fields and preserves Ethiopic text', async t => {
  const send = t.mock.method(globalThis, 'fetch', async () => Response.json({ ok: true }))
  const response = await submit({ unexpected: 'ignore me' })
  assert.equal(response.status, 200)
  assert.equal((await response.json()).ok, true)
  const [endpoint, options] = send.mock.calls[0].arguments
  assert.equal(endpoint, 'https://formspree.io/f/testid')
  assert.equal(options.method, 'POST')
  assert.equal(options.redirect, 'manual')
  assert.equal(options.headers.Referer, origin + '/')
  const { brief, ...rest } = fields
  assert.deepEqual(JSON.parse(options.body), { ...rest, message: brief })
})

test('native POST redirects without exposing the inquiry in the URL', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ next: '/thanks' }))
  const result = await submit({ brief: 'አ'.repeat(4000) }, { accept: 'text/html' })
  assert.equal(result.status, 303)
  assert.equal(result.headers.get('location'), '/thanks')
})

test('rejects malformed, automated and cross-site submissions locally', async t => {
  const send = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected provider call'))
  for (const invalid of [
    { website: 'bot' }, { name: ' ' }, { email: 'bad' }, { languages: ' ' }, { service: 'other' },
    { brief: '  ' }, { brief: 'a'.repeat(4001) }, { email: 'demo@example.org\r\ncc:other@example.org' },
  ]) assert.equal((await submit(invalid)).status, 400)
  assert.equal((await submit({ brief: 'አ'.repeat(6000) })).status, 413)
  assert.equal((await submit({}, { origin: 'https://other.example' })).status, 403)
  assert.equal((await onRequest({ request: new Request(origin), env: {} })).status, 405)
  assert.equal(send.mock.callCount(), 0)
})

test('missing settings never report success or reflect user content', async () => {
  const response = await submit({ brief: '<script>test()</script>' }, { env: {}, accept: 'text/html' })
  assert.equal(response.status, 503)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const html = await response.text()
  assert.doesNotMatch(html, /<script>|demo@example.org/)
  assert.match(html, /mailto:ezrayit@gmail.com/)
})

test('provider errors, throttling, unexpected responses and timeouts preserve failure status', async t => {
  const send = t.mock.method(globalThis, 'fetch')
  for (const [mock, status] of [
    [() => Response.json({ ok: false }), 502],
    [() => Response.json({ next: '/error', error: 'Submission rejected' }), 502],
    [() => Response.redirect('https://example.org/other', 307), 502],
    [() => new Response('error', { status: 429 }), 429],
    [() => new Response('check your browser'), 502],
    [() => { throw new Error('timeout') }, 502],
  ]) {
    send.mock.mockImplementation(mock)
    const response = await submit()
    assert.equal(response.status, status)
    assert.equal((await response.json()).ok, false)
  }
})
