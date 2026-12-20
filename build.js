import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'

const read = (file) => readFileSync('src/' + file, 'utf8')
const write = (file, contents) => writeFileSync('dist/' + file, contents)
const project = JSON.parse(readFileSync('wrangler.jsonc', 'utf8')).name
// Cloudflare sets a deployment-specific URL. Canonicals use the stable project hostname.
const host = process.env.CF_PAGES_URL && new URL(process.env.CF_PAGES_URL).hostname
const pagesHost = host?.endsWith('.pages.dev') ? host.split('.').slice(-3).join('.') : project + '.pages.dev'
const base = new URL(process.env.SITE_URL || 'https://' + pagesHost)
if (base.protocol !== 'https:' || base.href !== base.origin + '/') {
  throw new Error('SITE_URL must be an HTTPS origin without a path, query or credentials.')
}
const origin = base.origin
mkdirSync('dist/assets', { recursive: true })
for (const file of [
  '_headers', '_routes.json', 'site.js', 'styles.css', 'amharic.css', 'amharic.js',
  'assets/share.png', 'assets/icon.png', 'assets/favicon.png', 'assets/testimonial-portraits.webp',
  'assets/noto-sans-ethiopic.woff2', 'assets/noto-sans-ethiopic-OFL.txt',
]) copyFileSync('src/' + file, 'dist/' + file)

const organization = {
  '@type': 'Organization', '@id': origin + '/#organization', name: 'Ahh Translate',
  url: origin + '/', logo: origin + '/assets/icon.png', email: 'ezrayit@gmail.com',
  telephone: '+251945896574', founder: { '@type': 'Person', name: 'Ezra Tsige' },
}
const paths = []
for (const name of ['index', 'amharic', 'privacy', 'thanks', '404']) {
  const url = origin + (name === 'index' ? '/' : '/' + name)
  const indexable = name !== '404' && name !== 'thanks'
  let html = read(name + '.html')
    .replaceAll('href="index.html', 'href="/')
    .replaceAll('href="amharic.html', 'href="/amharic')
  const title = html.match(/<title>(.*?)<\/title>/)[1]
  const description = html.match(/name="description"\s+content="([^"]+)"/)?.[1]
  let tags = `<link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon.png" />
    <link rel="apple-touch-icon" href="/assets/icon.png" />
    <link rel="preload" href="/assets/noto-sans-ethiopic.woff2" as="font" type="font/woff2" crossorigin />`
  if (indexable) {
    if (!description) throw new Error('Missing description for ' + name)
    paths.push(url)
    const schema = {
      '@context': 'https://schema.org',
      '@type': name === 'amharic' ? 'LearningResource' : 'WebPage',
      name: title, url, description, inLanguage: 'en', publisher: organization,
    }
    if (name === 'index') schema.mainEntity = {
      '@type': 'Service', name: 'Ethiopian language services',
      serviceType: ['Translation', 'Transcription', 'Localization', 'Subtitling', 'Editing', 'Proofreading', 'Bilingual review'],
      provider: { '@id': organization['@id'] },
    }
    tags += `
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Ahh Translate" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${origin}/assets/share.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Ahh Translate. Ethiopian language services by Ezra Tsige." />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${origin}/assets/share.png" />
    <script type="application/ld+json">${JSON.stringify(schema)}</script>`
  } else tags += '\n    <meta name="robots" content="noindex" />'
  write(name + '.html', html.replace('</head>', '  ' + tags + '\n  </head>'))
}
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`)
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(url => '  <url><loc>' + url + '</loc></url>').join('\n')}
</urlset>
`)
console.log('Built dist for ' + origin)
