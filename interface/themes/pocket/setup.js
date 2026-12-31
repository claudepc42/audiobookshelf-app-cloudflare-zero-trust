import { DOT, filters, LINE } from './filters'

/* The color of the plastic case is the accent color. NanoHive's gold is what everybody starts with, so it means "not picked yet",
   and then the case is purple. */
const PURPLE = '#6654a6'
const NOT_PICKED = '#e0c27a'

const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mix = (hex, other, share) => `#${parts(hex).map((v, i) => Math.round(v + (parts(other)[i] - v) * share).toString(16).padStart(2, '0')).join('')}`
const brightness = (hex) => parts(hex).reduce((sum, v, i) => sum + v * [0.299, 0.587, 0.114][i], 0)

// The phone's keyboard lies over the page without making it smaller, so a field on a screen moves up out of its way
const makeRoom = ({ target }) => target.matches?.('#content .pk-field:not([type=date], select)') && setTimeout(() => target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250)

export default function ({ options, watchOptions }) {
  document.addEventListener('focusin', makeRoom)
  document.body.insertAdjacentHTML('beforeend', filters())
  document.documentElement.style.setProperty('--pk-dot', `${DOT}px`)
  document.documentElement.style.setProperty('--pk-line', `${LINE}px`)
  watchOptions(() => {
    const picked = String(options.accentColor || '').toLowerCase()
    const color = /^#[0-9a-f]{6}$/.test(picked) && picked !== NOT_PICKED ? picked : PURPLE
    const light = brightness(color) > 150
    const colors = {
      case: color,
      'case-light': mix(color, '#ffffff', 0.16),
      'case-dark': mix(color, '#000000', 0.18),
      'case-edge': mix(color, '#ffffff', 0.38),
      'case-hole': mix(color, '#000000', 0.45),
      'case-text': light ? '#1d1a26' : mix(color, '#ffffff', 0.84)
    }
    Object.entries(colors).forEach(([name, value]) => document.documentElement.style.setProperty(`--pk-${name}`, value))
  })
}
