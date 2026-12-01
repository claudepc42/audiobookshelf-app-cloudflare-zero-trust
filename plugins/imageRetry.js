// Recovers an <img> cover whose request failed (a dead zone, a dropped connection). A failed image is
// never requested again by the browser on its own, so a cover that failed once stayed broken until its
// card was rebuilt. Used by the covers that are plain <img> tags; BookCover.vue has its own version.
//
// On a failure: first show the saved copy of the cover (plugins/coverCache.js) if there is one; otherwise
// reload the live URL with a growing delay. When the phone reports it is online again, covers showing a
// saved copy go back to the live one, and covers that ran out of retries get another go.
const MAX_RETRIES = 5
const RETRY_BASE_MS = 2000
const RETRY_PARAM = /([?&])retry=\d+$/

// Images that ran out of retries, tried once more when the phone reports it is back online
const gaveUp = new Set()
// Images currently showing a saved copy instead of the live cover
const showingSaved = new Set()

const baseSrc = (src) => (src || '').replace(RETRY_PARAM, '')

// Offline, a timed retry cannot succeed: it only sends requests that fail. Wait for the 'online' event instead.
export const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false

// One shared timer per cover and attempt number, whoever asks (a card, the carousel, a series stack, BookCover).
// They all fire together with the same retry number in the URL, so the WebView sends one request, not one each.
const pendingRetries = new Map()
export function scheduleCoverRetry(base, attempt, run) {
  const key = `${base}|${attempt}`
  let runs = pendingRetries.get(key)
  if (!runs) {
    runs = new Set()
    pendingRetries.set(key, runs)
    setTimeout(() => {
      pendingRetries.delete(key)
      runs.forEach((fn) => fn())
    }, RETRY_BASE_MS * Math.pow(2, attempt))
  }
  runs.add(run)
  return () => runs.delete(run)
}
const getCoverCache = () => (typeof window !== 'undefined' && window.$nuxt ? window.$nuxt.$coverCache : null)

// True while the img is showing the saved copy we put there (the card may since have been reused)
const isShowingSaved = (img) => !!img.dataset.savedUrl && img.getAttribute('src') === img.dataset.savedUrl

function clearSaved(img) {
  showingSaved.delete(img)
  delete img.dataset.savedUrl
  delete img.dataset.liveUrl
}

// Call from the img's @load handler on server covers: keeps a saved copy for when a later load fails
export function rememberCover(img) {
  if (!img || !img.getAttribute('src') || isShowingSaved(img)) return
  getCoverCache()?.remember(baseSrc(img.getAttribute('src')))
}

// Call from the img's @error handler: retryImageLoad(event.target)
export async function retryImageLoad(img) {
  if (!img || !img.getAttribute('src')) return
  const current = img.getAttribute('src')

  // A saved copy handed out by the v-saved-cover directive: the directive deals with a copy that will not load
  if (current.startsWith('blob:') && !isShowingSaved(img)) return

  // The saved copy itself would not load: back to the live URL, and do not try the saved copy again
  if (isShowingSaved(img)) {
    const live = img.dataset.liveUrl
    clearSaved(img)
    img.dataset.savedBroken = '1'
    img.src = live
    return
  }
  // The card was reused for another book: forget everything about the previous one
  if (img.dataset.savedUrl) clearSaved(img)

  const base = baseSrc(current)
  if (img.dataset.retryBase !== base) {
    img.dataset.retryBase = base
    img.dataset.retries = '0'
    delete img.dataset.savedBroken
  }

  // First choice: the saved copy of this cover
  if (!img.dataset.savedBroken) {
    const saved = await getCoverCache()?.fallbackUrl(base)
    if (saved && img.isConnected && img.getAttribute('src') === current) {
      img.dataset.liveUrl = base
      img.dataset.savedUrl = saved
      showingSaved.add(img)
      img.src = saved
      return
    }
  }

  const attempt = Number(img.dataset.retries || 0)
  // Out of retries, or offline (no point asking): the 'online' event gives it another go
  if (attempt >= MAX_RETRIES || isOffline()) {
    gaveUp.add(img)
    return
  }
  img.dataset.retries = String(attempt + 1)
  scheduleCoverRetry(base, attempt, () => {
    // Gone from the page, or showing a different picture by now
    if (!img.isConnected || baseSrc(img.getAttribute('src')) !== base) return
    img.src = `${base}${base.includes('?') ? '&' : '?'}retry=${attempt + 1}`
  })
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    // Showing a saved copy: go back to the live cover
    ;[...showingSaved].forEach((img) => {
      if (!img.isConnected || !isShowingSaved(img)) return clearSaved(img)
      const live = img.dataset.liveUrl
      clearSaved(img)
      img.dataset.retries = '0'
      img.src = live
    })
    const images = [...gaveUp]
    gaveUp.clear()
    images.forEach((img) => {
      if (!img.isConnected) return
      img.dataset.retries = '0'
      retryImageLoad(img)
    })
  })
}
