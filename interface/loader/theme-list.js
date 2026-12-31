import { whileOpen } from './layer'
import { activeId, themeList, use } from './themes'

/* The list you get from "Custom themes" in the menu, or by holding three fingers on the screen for two seconds. It is the way back
   from a theme that can't be used, so it is drawn right here, without a theme, the app's styles or its parts. */
const HOLD = 2000
const SLACK = 40

export function openThemeList() {
  if (document.getElementById('interface-list')) return
  const holder = document.createElement('div')
  holder.id = 'interface-list'
  const page = holder.attachShadow({ mode: 'open' })
  page.innerHTML = `<style>
      :host { all: initial; position: fixed; inset: 0; z-index: 2147483647; background: rgba(0, 0, 0, 0.75); display: grid; place-items: center; }
      div { width: min(320px, 86vw); max-height: 80vh; overflow-y: auto; background: #222; border-radius: 12px; padding: 12px; font: 16px system-ui, sans-serif; color: #fff; }
      p { margin: 6px 8px 12px; }
      button { display: block; width: 100%; min-height: 52px; margin-top: 6px; padding: 0 14px; border: 1px solid #666; border-radius: 8px; background: #333; color: #fff; font: inherit; text-align: left; }
      button[aria-current] { background: #fff; color: #000; }
    </style><div role="dialog" aria-label="Interface"><p>Interface</p></div>`
  const close = () => {
    holder.remove()
    turn(false)
  }
  // The back button closes it, like every other pop-up
  const turn = whileOpen(close)
  const add = (text, tapped, current) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = text
    if (current) button.setAttribute('aria-current', 'true')
    button.addEventListener('click', tapped)
    page.querySelector('div').appendChild(button)
  }
  themeList().forEach(({ id, name }) =>
    add(
      name,
      () => {
        close()
        use(id)
      },
      id === activeId()
    )
  )
  add('Cancel', close)
  document.documentElement.appendChild(holder)
  turn(true)
}

export function watchThreeFingers() {
  let timer = null
  let from = []
  const stop = () => {
    clearTimeout(timer)
    timer = null
  }
  const spots = (e) => [...e.touches].map((touch) => [touch.clientX, touch.clientY])
  const quiet = { capture: true, passive: true }
  window.addEventListener(
    'touchstart',
    (e) => {
      stop()
      if (e.touches.length !== 3) return
      from = spots(e)
      timer = setTimeout(openThemeList, HOLD)
    },
    quiet
  )
  window.addEventListener('touchmove', (e) => timer && spots(e).some(([x, y], i) => Math.hypot(x - from[i]?.[0], y - from[i]?.[1]) > SLACK) && stop(), quiet)
  window.addEventListener('touchend', stop, quiet)
  window.addEventListener('touchcancel', stop, quiet)
}
