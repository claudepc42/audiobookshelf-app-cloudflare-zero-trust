import { DOT, filters, LINE } from './filters'
import { caseOf } from './ui/cases'

const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mix = (hex, other, share) => `#${parts(hex).map((v, i) => Math.round(v + (parts(other)[i] - v) * share).toString(16).padStart(2, '0')).join('')}`
const brightness = (hex) => parts(hex).reduce((sum, v, i) => sum + v * [0.299, 0.587, 0.114][i], 0)

// The phone's keyboard lies over the page without making it smaller, so a field on a screen moves up out of its way
const makeRoom = ({ target }) => target.matches?.('#content .p2-field, .p2-power-on .p2-field') && setTimeout(() => target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 250)

// How much larger than written this phone makes all letters. On Android that is a setting of the whole phone
const GROW = 1.3
function larger() {
  const probe = document.createElement('i')
  probe.style.cssText = 'position: absolute; visibility: hidden; display: block; font-size: 100px; line-height: 1'
  probe.textContent = 'M'
  document.body.appendChild(probe)
  const times = probe.getBoundingClientRect().height / 100
  probe.remove()
  return times || 1
}

export default function ({ options, watchOptions, edges }) {
  document.addEventListener('focusin', makeRoom)
  document.body.insertAdjacentHTML('beforeend', filters())
  document.documentElement.style.setProperty('--p2-dot', `${DOT}px`)
  document.documentElement.style.setProperty('--p2-line', `${LINE}px`)
  const times = larger()
  document.documentElement.style.setProperty('--p2-px', `${Math.min(times, GROW) / times}px`)
  document.documentElement.style.setProperty('--p2-big', `${1 / times}px`)
  watchOptions(() => {
    const color = caseOf(options.caseColor)
    // On a light case the letters are dark, and so is the phone's clock
    const light = brightness(color) > 150
    const colors = {
      case: color,
      'case-light': mix(color, '#ffffff', 0.16),
      'case-dark': mix(color, '#000000', 0.18),
      'case-edge': mix(color, '#ffffff', 0.38),
      'case-hole': mix(color, '#000000', 0.45),
      'case-text': light ? '#1d1a26' : mix(color, '#ffffff', 0.84)
    }
    Object.entries(colors).forEach(([name, value]) => document.documentElement.style.setProperty(`--p2-${name}`, value))
    // The case goes on behind the clock, and below the buttons
    edges(colors.case, colors['case-dark'], light)
  })
}
