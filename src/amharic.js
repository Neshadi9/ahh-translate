const tools = document.querySelector('.alphabet-tools')
const letterFilter = document.getElementById('letter-filter')
const clear = document.getElementById('clear-letter-filter')
const status = document.getElementById('letter-results')
const aliases = {
  š: 'sh',
  č: 'ch',
  ñ: 'ny',
  ž: 'zh',
  čʼ: 'ch ejective',
  pʼ: 'p ejective',
  ṭ: 't ejective',
  q: 'q k ejective',
}

function normalize(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

const series = Array.from(document.querySelectorAll('#fidel-chart tbody tr'), (row) => {
  const key = row.querySelector('.series-key').textContent.trim()
  const letters = Array.from(row.cells)
    .slice(1)
    .map((cell) => cell.textContent)
    .join('')
  return { row, keywords: normalize([letters, key, aliases[key] ?? ''].join(' ')) }
})

function updateAlphabet() {
  const terms = normalize(letterFilter.value.trim()).split(/\s+/).filter(Boolean)
  let visible = 0
  for (const { row, keywords } of series) {
    row.hidden = !terms.every((term) => keywords.includes(term))
    if (!row.hidden) visible++
  }
  status.textContent =
    visible === 0
      ? 'No matching series. Try a single Ethiopic letter or a sound such as sh.'
      : `Showing ${visible} of ${series.length} series`
}

letterFilter.addEventListener('input', updateAlphabet)
clear.addEventListener('click', () => {
  letterFilter.value = ''
  updateAlphabet()
  letterFilter.focus()
})
updateAlphabet()
tools.hidden = false

const contentsLinks = document.querySelectorAll('.guide-contents nav a')
const chapters = Array.from(document.querySelectorAll('.chapter-details'))
const expandAll = document.getElementById('guide-expand-all')

function openLinkedChapter(hash) {
  const target = hash ? document.getElementById(hash.slice(1)) : null
  const chapter = target?.closest('.guide-chapter')
  if (chapter) chapter.querySelector('.chapter-details').open = true
}

function updateContents() {
  openLinkedChapter(location.hash)
  contentsLinks.forEach((link) => {
    if (link.hash === location.hash) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
window.addEventListener('hashchange', updateContents)
updateContents()

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]')
  if (link) openLinkedChapter(link.hash)
})

function updateExpandButton() {
  expandAll.textContent = chapters.every((chapter) => chapter.open)
    ? 'Collapse all chapters'
    : 'Expand all chapters'
}

chapters.forEach((chapter) => chapter.addEventListener('toggle', updateExpandButton))
expandAll.addEventListener('click', () => {
  const open = !chapters.every((chapter) => chapter.open)
  chapters.forEach((chapter) => {
    chapter.open = open
  })
  updateExpandButton()
})
updateExpandButton()
expandAll.hidden = false

const units = '፩፪፫፬፭፮፯፰፱'
const tens = '፲፳፴፵፶፷፸፹፺'
const maxNumeral = 999999999999999999n

function formatPair(value) {
  const ten = Math.floor(value / 10)
  const unit = value % 10
  return (ten ? tens[ten - 1] : '') + (unit ? units[unit - 1] : '')
}

function formatEthiopic(value) {
  if (value < 100n) return formatPair(Number(value))
  const multiplier = value >= 10000n ? 10000n : 100n
  const prefix = value / multiplier
  const suffix = value % multiplier
  return (
    (prefix === 1n ? '' : formatEthiopic(prefix)) +
    (multiplier === 100n ? '፻' : '፼') +
    (suffix === 0n ? '' : formatEthiopic(suffix))
  )
}

function parsePair(pair) {
  if (!/^[፲-፺]?[፩-፱]?$/.test(pair))
    throw new Error(
      'Check the order of the numeral signs. Write the tens sign before the units sign.',
    )
  const [first, second] = pair
  if (!first) return 0n
  const ten = tens.indexOf(first) + 1
  const unit = units.indexOf(second ?? first) + 1
  return BigInt(ten * 10 + unit)
}

function parseHundreds(group) {
  const pieces = group.split('፻')
  if (pieces.length > 2) throw new Error('Use one ፻ sign in each group below 10,000.')
  if (pieces.length === 1) return parsePair(group)
  const [hundreds, remainder] = pieces
  return (hundreds ? parsePair(hundreds) : 1n) * 100n + parsePair(remainder)
}

function parseEthiopic(text) {
  const numeral = text.replace(/\s/g, '')
  if (!/^[፩-፼]+$/.test(numeral))
    throw new Error('Enter only Ethiopic numeral signs, such as ፳፫፻፵፭.')
  const groups = numeral.split('፼')
  return groups.reduce(
    (total, group, index) => total * 10000n + (index === 0 && !group ? 1n : parseHundreds(group)),
    0n,
  )
}

function parseDecimal(text) {
  if (!/^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/.test(text)) {
    throw new Error('Enter a positive whole number in digits 0–9. Commas may separate thousands.')
  }
  return BigInt(text.replace(/,/g, ''))
}

const converter = document.getElementById('converter-form')
const direction = document.getElementById('converter-direction')
const numeralInput = document.getElementById('converter-input')
const inputLabel = document.getElementById('converter-input-label')
const result = document.getElementById('converter-output')

function showResult(text, language = 'en', error = false) {
  result.textContent = text
  result.lang = language
  result.classList.toggle('converter-error', error)
}

function updateConverterInput() {
  const toEthiopic = direction.value === 'to-ethiopic'
  numeralInput.placeholder = toEthiopic ? 'For example, 2,345' : 'For example, ፳፫፻፵፭'
  numeralInput.inputMode = toEthiopic ? 'numeric' : 'text'
  inputLabel.textContent = toEthiopic ? 'Number in digits 0–9' : 'Number in Ethiopic signs'
  showResult('Enter a number to convert.')
}

function convertNumeral() {
  const text = numeralInput.value.trim()
  const toEthiopic = direction.value === 'to-ethiopic'
  try {
    const number = toEthiopic ? parseDecimal(text) : parseEthiopic(text)
    if (number === 0n)
      throw new Error(
        'Traditional Ethiopic numerals have no zero sign. Try a positive whole number.',
      )
    if (number > maxNumeral)
      throw new Error('This converter supports numbers of up to 18 decimal digits.')
    showResult(
      toEthiopic ? formatEthiopic(number) : number.toLocaleString('en-US'),
      toEthiopic ? 'am' : 'en',
    )
  } catch (error) {
    showResult(error.message, 'en', true)
  }
}

converter.addEventListener('submit', (event) => {
  event.preventDefault()
  convertNumeral()
})
direction.addEventListener('change', () => {
  numeralInput.value = ''
  updateConverterInput()
})
converter.querySelectorAll('[data-numeral-example]').forEach((button) => {
  button.addEventListener('click', () => {
    direction.value = button.dataset.direction
    updateConverterInput()
    numeralInput.value = button.dataset.numeralExample
    convertNumeral()
  })
})
converter.hidden = false
