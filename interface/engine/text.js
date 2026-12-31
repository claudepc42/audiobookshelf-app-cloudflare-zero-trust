// Descriptions can contain page code. It is read as code and only the text is kept; nothing in it ever runs
const known = new Map()
const read = (raw) => new DOMParser().parseFromString(raw, 'text/html').body.textContent || ''

// In one go, for a few lines on a card
export function plainText(raw) {
  if (!known.has(raw)) known.set(raw, read(raw))
  return known.get(raw)
}

// With its paragraphs, as line breaks. NH source: enhancements.js:3745-3750
export function paragraphs(raw) {
  if (!raw) return ''
  const broken = String(raw)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
  return read(broken)
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/* A description taken apart: words, links, moments such as 12:34 (they lead into the episode) and new lines. One after the other
   they make the whole text, see episode-page on the parts list. */
const MOMENT = /\b\d{1,2}:\d{1,2}(?::\d{1,2})?\b/g
const secondsOf = (moment) => moment.split(':').reduce((sum, part) => sum * 60 + Number(part), 0)
const BLOCKS = /^(P|DIV|LI|UL|OL|H[1-6]|BLOCKQUOTE|TR|TABLE|SECTION|ARTICLE)$/
const taken = new Map()

export function takenApart(raw) {
  if (taken.has(raw)) return taken.get(raw)
  const found = []
  const add = (kind, text, more) => found.push({ kind, text, at: null, address: '', ...more })
  const line = () => found.length && found[found.length - 1].kind !== 'line' && add('line', '')
  const words = (text) => {
    let from = 0
    for (const { 0: moment, index } of text.matchAll(MOMENT)) {
      if (index > from) add('words', text.slice(from, index))
      add('moment', moment, { at: secondsOf(moment) })
      from = index + moment.length
    }
    if (from < text.length) add('words', text.slice(from))
  }
  const walk = (node) => {
    // Plain descriptions have line breaks of their own, in page code they mean nothing
    if (node.nodeType === Node.TEXT_NODE) {
      const lines = /<\w/.test(raw) ? [node.data.replace(/\s+/g, ' ')] : node.data.split('\n')
      return lines.forEach((one, i) => {
        if (i) add('line', '')
        if (one.trim() || (one && found.length)) words(one)
      })
    }
    if (node.nodeType !== Node.ELEMENT_NODE || /^(SCRIPT|STYLE)$/.test(node.tagName)) return
    if (node.tagName === 'BR') return add('line', '')
    const address = node.tagName === 'A' ? node.getAttribute('href') || '' : ''
    const text = node.textContent.trim()
    if (/^https?:/i.test(address) && text) return add('link', text, { address })
    const block = BLOCKS.test(node.tagName)
    if (block) line()
    if (node.tagName === 'LI') add('words', '• ')
    node.childNodes.forEach(walk)
    if (block) line()
    // A little room between paragraphs
    if (node.tagName === 'P') add('line', '')
  }
  new DOMParser().parseFromString(String(raw || ''), 'text/html').body.childNodes.forEach(walk)
  while (found.length && (found[found.length - 1].kind === 'line' || !found[found.length - 1].text.trim())) found.pop()
  const all = found.map((one, id) => ({ id, ...one }))
  taken.set(raw, all)
  return all
}
