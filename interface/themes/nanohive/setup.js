import { changeOptions, memory } from '@/interface/kit'
import { loadChosenFont, loadNhFont } from './font'
import { BASE_THEMES } from './colors'
import { GLASS, PANEL } from './glass'

const GOLD = '#e0c27a'

// NH source: enhancements.js hexToRgba() (lines 89-95). Only a malformed value falls back to the default gold; a channel of
// 00 is a real value (it once turned orange, #ff9800, into salmon)
const channels = (hex) => (/^#[0-9a-f]{6}$/i.test(hex) ? hex : GOLD).match(/[0-9a-f]{2}/gi).map((c) => parseInt(c, 16))

/* NanoHive's own colors, font, text sizes and glass effects, from its options. They go on <html> as --nh-* values, over the
   ones in theme.css. Ported from enhancements.js applySettings() (lines 101-129).

   Always in place, also while another interface is on: a theme may use them too. */
function paint({ options }) {
  const base = BASE_THEMES[options.baseTheme] || BASE_THEMES.warm
  const accent = options.accentColor || GOLD
  const [r, g, b] = channels(accent)
  const page = document.documentElement
  const set = (name, value) => page.style.setProperty(name, value)

  set('--nh-canvas', base.canvas)
  set('--nh-rail', base.rail)
  set('--nh-raised', base.raised)
  set('--nh-bg-rgb', base.rgb)
  set('--nh-amber', accent)
  set('--nh-amber-hover', accent + 'ee')
  set('--nh-amber-rgb', `${r}, ${g}, ${b}`)
  set('--nh-amber-shadow', `rgba(${r}, ${g}, ${b}, 0.3)`)
  set('--nh-amber-tint', `rgba(${r}, ${g}, ${b}, 0.12)`)
  set('--nh-serif', `"${options.mainFont || 'Merriweather'}", "Spectral", Georgia, serif`)
  set('--nh-font-scale', options.fontScale || 1)
  set('--nh-drawer-font-scale', options.drawerFontScale || 1)

  // What was saved in the glass tuner. The unit matters: blur(12) without px is invalid CSS and drops the whole filter,
  // while the tuner's slider would still show the right number
  Object.entries(options.nhGlassEffect?.cssVars || {}).forEach(([name, value]) => {
    set(name, `${parseFloat(value)}${GLASS.find((control) => control.prop === name)?.unit || ''}`)
  })

  page.classList.toggle('nh-stock-series', options.customSeriesCards === false)
}

// The glass values NanoHive ships with are put in place once, ever, over whatever was active then. The three slots stay
async function shipGlass() {
  const KEY = 'nh-glass-defaults-applied'
  if ((await memory.get(KEY)) === 'true') return
  await changeOptions({ nhGlassEffect: { cssVars: Object.fromEntries(GLASS.map((control) => [control.prop, control.default])), panel: { ...PANEL } } })
  await memory.set(KEY, 'true')
}

export default (theme) => {
  theme.watchOptions(() => paint(theme))
  theme.settingsLoaded.then(() => {
    /* Both fonts come from Google, so another theme doesn't ask for them. The app's own look needs the one you picked: its list of
       narrators is drawn by NanoHive. Not earlier than this: until your settings are there, nobody knows which look is on */
    theme.watch(theme.isOn, (on) => on && loadNhFont())
    theme.watch(() => (theme.isOn() || theme.themesOff()) && (theme.options.mainFont || 'Spectral'), (font) => font && loadChosenFont(font))
    shipGlass()
  })
}
