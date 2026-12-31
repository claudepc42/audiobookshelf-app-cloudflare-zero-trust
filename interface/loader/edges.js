import Vue from 'vue'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'
import { app } from '../engine/app'

/* The strips behind the phone's own bars: the one with the clock, and the one you swipe up from. On Android the page ends there, so
   no style reaches them, and the phone has to be told (AbsEdges.kt). On an iPhone the page goes on behind them, but the app starts
   below the one on top (.layout-wrapper), and what you see there is the back of the page. A theme says its two colors in setup.js,
   see setUp() in themes.js. Everybody else has the gray of the app, and an iPhone's own look for the back. */
const GRAY = { top: '#232323', bottom: '#232323', dark: null }
const Phone = registerPlugin('AbsEdges')

// theme -> { top, bottom }. now: what the phone was told last, for the checks
export const edges = Vue.observable({ of: {}, now: null })
// dark: whether the clock on top has to be dark to be seen. Without it the phone decides by itself
export const paintEdges = (theme, top, bottom = top, dark = null) => Vue.set(edges.of, theme, { top, bottom, dark })

/* The next start begins in this color as well: the page before there is anything on it, see firstColor in ../build.js, and the strips,
   which the phone remembers by itself */
const FIRST = 'interface-first-color'
const remember = ({ top }) => (top === GRAY.top ? localStorage.removeItem(FIRST) : localStorage.setItem(FIRST, top))
// By now the theme's own styles are there
export const forgetFirstColor = () => ['background', '--color-bg'].forEach((name) => document.documentElement.style.removeProperty(name))

// The iPhone's side of it. Without colors of a theme's own the page is behind the clock, and the app's own light look is a light page
const lightPage = () => document.documentElement.dataset.theme === 'light'
function paintIphone({ top, bottom, dark }) {
  const own = top !== GRAY.top
  document.body.style.background = own ? `linear-gradient(${top} 50%, ${bottom} 50%)` : ''
  return StatusBar.setStyle({ style: (own ? dark : lightPage()) ? Style.Light : Style.Dark })
}
const paint = (colors) => {
  const platform = Capacitor.getPlatform()
  if (platform === 'android') return Phone.paint(colors)
  return platform === 'ios' ? paintIphone(colors) : Promise.resolve()
}

const tell = (colors) => paint(colors).catch((error) => console.warn('[interface] the strips keep their color:', error?.message || error))

// chain: the theme in charge and what it builds on
export function watchEdges(chain) {
  // Light, dark or black is picked in Settings, and the app writes it on the page
  if (Capacitor.getPlatform() === 'ios') new MutationObserver(() => edges.now && tell(edges.now)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  app.store.watch(
    () => chain().map((theme) => edges.of[theme]).find(Boolean) || GRAY,
    (colors) => {
      if (['top', 'bottom', 'dark'].every((what) => colors[what] === edges.now?.[what])) return
      edges.now = colors
      remember(colors)
      tell(colors)
    },
    { immediate: true }
  )
}
