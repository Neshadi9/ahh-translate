const samples = {
  notice: {
    type: 'PUBLIC NOTICE',
    sourceLanguage: 'ENGLISH',
    targetLanguage: 'AMHARIC',
    sourceLang: 'en',
    targetLang: 'am',
    source: 'The library will be closed on Monday. It will reopen on Tuesday.',
    target: 'ቤተ መጻሕፍቱ ሰኞ ዝግ ይሆናል። ማክሰኞ እንደገና ይከፈታል።',
    note: 'Both weekdays stay explicit so readers can quickly find the closure and reopening days.',
  },
  interface: {
    type: 'APP INTERFACE',
    sourceLanguage: 'ENGLISH',
    targetLanguage: 'AMHARIC',
    sourceLang: 'en',
    targetLang: 'am',
    source: 'Save changes',
    target: 'ለውጦቹን አስቀምጥ',
    note: 'A direct instruction names the action and what it affects. The label should be reviewed alongside the other controls in the product.',
  },
  prose: {
    type: 'GENERAL PROSE',
    sourceLanguage: 'AMHARIC',
    targetLanguage: 'ENGLISH',
    sourceLang: 'am',
    targetLang: 'en',
    source: 'ተስማምተናል፣ ነገር ግን ጊዜ ያስፈልገናል።',
    target: 'We agree, but we need time.',
    note: '“But” preserves the contrast. “More time” would fit if the surrounding text established an existing deadline.',
  },
}

document.querySelectorAll('[data-sample]').forEach((button) => {
  button.addEventListener('click', () => {
    const sample = samples[button.dataset.sample]
    document
      .querySelectorAll('[data-sample]')
      .forEach((item) => item.setAttribute('aria-pressed', String(item === button)))
    document.getElementById('sample-type').textContent = sample.type
    document.getElementById('source-label').textContent = sample.sourceLanguage
    document.getElementById('target-label').textContent = sample.targetLanguage
    for (const side of ['source', 'target']) {
      const paragraph = document.getElementById(`${side}-text`)
      paragraph.textContent = sample[side]
      paragraph.lang = sample[`${side}Lang`]
    }
    document.getElementById('sample-note').textContent = sample.note
  })
})

document.querySelectorAll('[data-service]').forEach((link) => {
  link.addEventListener('click', () => {
    document.getElementById('service').value = link.dataset.service
  })
})

// These quotes and attributions were approved by each client.
const clientTestimonials = [
  {
    name: 'Jessica M.',
    role: 'Localization Manager',
    initials: 'JM',
    portrait: 'jessica',
    quote:
      'Ezra helped localize our betting website for Amharic readers. He paid attention to how the wording would read on the site, so the copy felt natural in context.',
  },
  {
    name: 'Jian Xi',
    role: 'Dataset Trainer',
    initials: 'JX',
    portrait: 'jian',
    quote:
      'Ezra helped us document Amharic pronunciation, syllable patterns, and metaphors for our training dataset. His explanations helped us understand both how the language sounds and how expressions carry meaning in context.',
  },
  {
    name: 'Muhammed M.',
    role: 'Product Manager',
    initials: 'MM',
    portrait: 'muhammed',
    quote:
      'Ezra wrote a guidebook for our app that explains what users need to do step by step. The instructions give new users a clear place to start.',
  },
]
const testimonialCards = document.getElementById('testimonial-cards')

for (const { quote, name, role, initials, portrait } of clientTestimonials) {
  if (!quote?.trim()) continue
  const card = document.createElement('figure')
  card.className = 'testimonial'
  const quotation = document.createElement('blockquote')
  const paragraph = document.createElement('p')
  paragraph.textContent = quote
  quotation.append(paragraph)
  const attribution = document.createElement('figcaption')
  const avatar = document.createElement('span')
  avatar.className = 'testimonial-avatar'
  avatar.textContent = initials
  avatar.setAttribute('aria-hidden', 'true')
  if (portrait) avatar.dataset.portrait = portrait
  const byline = document.createElement('div')
  const clientName = document.createElement('strong')
  clientName.textContent = name || 'Anonymous client'
  byline.append(clientName)
  if (role) byline.append(role)
  attribution.append(avatar, byline)
  card.append(quotation, attribution)
  testimonialCards.append(card)
}
document.getElementById('testimonials').hidden = testimonialCards.childElementCount === 0

const inquiry = document.getElementById('inquiry-form')
const submit = inquiry.querySelector('[type="submit"]')
const feedback = document.getElementById('form-status')
const brief = document.getElementById('brief')
brief.addEventListener('input', () => brief.setCustomValidity(''))

inquiry.addEventListener('submit', async (event) => {
  event.preventDefault()
  if (submit.disabled) return
  if (!brief.value.trim()) {
    brief.setCustomValidity('Please describe your project.')
    brief.reportValidity()
    return
  }
  submit.disabled = true
  feedback.classList.remove('error')
  feedback.textContent = 'Sending your inquiry…'
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(inquiry.action, {
      method: 'POST',
      body: new URLSearchParams(new FormData(inquiry)),
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
    const result = await response.json()
    if (response.ok && result.ok === true) {
      inquiry.reset()
      feedback.textContent = 'Thank you. Your inquiry was submitted for delivery to Ezra.'
    } else {
      feedback.classList.add('error')
      feedback.textContent = result.message || 'Please email ezrayit@gmail.com or use WhatsApp.'
    }
  } catch {
    feedback.classList.add('error')
    feedback.textContent =
      'We couldn’t confirm delivery. Your details are still here. Email ezrayit@gmail.com or use WhatsApp.'
  } finally {
    clearTimeout(timer)
    submit.disabled = false
  }
})
