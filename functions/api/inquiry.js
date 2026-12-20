const services = new Set([
  'Document translation', 'Audio and video transcription', 'Subtitling',
  'Website and app localization', 'Editing', 'Proofreading', 'Bilingual review',
  'Another language service',
])
const fallback = 'We couldn’t confirm delivery. Please email ezrayit@gmail.com or use WhatsApp.'
const invalid = 'Please check your name, email, service, languages and project description.'

// Only fixed messages are rendered. Never echo or log an inquiry.
function reply(request, status, message) {
  const headers = {
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex',
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "default-src 'none'; style-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'",
  }
  if (status === 405) headers.Allow = 'POST'
  const ok = status === 200
  if (request.headers.get('Accept')?.includes('application/json')) {
    return Response.json({ ok, message }, { status, headers })
  }
  if (ok) {
    return new Response(null, { status: 303, headers: { ...headers, Location: '/thanks' } })
  }
  headers['Content-Type'] = 'text/html; charset=utf-8'
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Check your inquiry | Ahh Translate</title><link rel="stylesheet" href="/styles.css"></head>
    <body><main class="wrap section simple-page"><p class="eyebrow">AHH TRANSLATE</p>
    <h1>Check your inquiry</h1><p>${message}</p>
    <p>Use your browser’s back button to review the form.</p>
    <div class="actions"><a class="button primary" href="mailto:ezrayit@gmail.com">Email Ezra</a>
    <a href="https://wa.me/251945896574">WhatsApp</a><a href="/#contact">Contact page</a></div>
    </main></body></html>`, { status, headers })
}

export async function onRequest({ request, env }) {
  const respond = (code, message) => reply(request, code, message)
  if (request.method !== 'POST') return respond(405, 'Please use the inquiry form.')
  const site = new URL(request.url).origin
  const origin = request.headers.get('Origin')
  if (origin && origin !== site) return respond(403, 'Please use the inquiry form.')
  if (!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get('Content-Type') || '')) {
    return respond(415, invalid)
  }
  // 4,000 Ethiopic characters can take 36,000 bytes after form encoding.
  const limit = 48000
  const length = request.headers.get('Content-Length')
  if (!length || Number(length) > limit) return respond(413, 'Please send a shorter description.')
  const fields = new URLSearchParams(await request.text())
  const value = (key) => fields.get(key)?.trim() || ''
  const name = value('name')
  const email = value('email')
  const service = value('service')
  const languages = value('languages')
  const message = value('brief')
  if (value('website') || !name || name.length > 120 || !languages || languages.length > 160 ||
      /[\r\n\0]/.test(name + languages + email) || !services.has(service) ||
      email.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) ||
      !message || message.length > 4000) {
    return respond(400, invalid)
  }
  const id = env.FORMSPREE_FORM_ID
  if (!id || !/^[a-zA-Z0-9_-]+$/.test(id)) return respond(503, fallback)
  try {
    const response = await fetch(`https://formspree.io/f/${id}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        // Formspree uses the referring site for domain checks. Exclude visitor query strings.
        Referer: site + '/',
      },
      body: JSON.stringify({ name, email, service, languages, message }),
      // Workers supports manual redirects. Reject 3xx below without forwarding the inquiry.
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
    })
    if (!response.ok) return respond(response.status === 429 ? 429 : 502, fallback)
    const result = await response.json()
    // Formspree's submission client also recognizes a "next" URL as confirmation.
    const accepted = result && (result.ok === true || typeof result.next === 'string')
    if (!accepted || result.ok === false || result.error || result.errors?.length) {
      return respond(502, fallback)
    }
    return respond(200, 'Inquiry submitted.')
  } catch {
    return respond(502, fallback)
  }
}
