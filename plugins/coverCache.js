// Saved copies of server covers. This is the FIRST place a cover is looked for, not a last resort:
//
//   * A cover already saved on the phone is shown straight away, with no network request at all.
//   * A cover not saved yet is downloaded once (through the app's own HTTP layer, the same one that handles
//     the Cloudflare session and token refresh), saved, and shown from the copy.
//   * Three sizes are kept per book, because Android decodes every image on screen and big images make
//     scrolling jerky: 'card' (500 px JPEG: shelves, grids, lists), 'mid' (1000 px JPEG: hero, book page) and
//     'full' (the original: full-screen and player views, which ask with raw=1). Each size is downloaded only
//     when a screen asks for it, and never twice. A missing 'card' is made from a bigger saved copy on the
//     phone (no network). Another saved size stands in on screen while the wanted one is being made.
//   * Copies are keyed by library item id and remember the cover's `ts` (the item's last-update stamp). When the
//     server reports a newer `ts`, the old copy stays on screen while the new one downloads, then the picture is
//     swapped. A cover is therefore downloaded once per change, not once per app start.
//   * Total size is capped and the least recently used copies are dropped first.
//   * If a cover cannot be saved (offline, server error) the live URL is used instead, with the retry handling
//     in BookCover.vue / imageRetry.js.
//
// Components use it three ways: the v-saved-cover directive (plain <img> and CSS backgrounds),
// $coverCache.use(url, callback) (components that need the result, e.g. BookCover) and
// $coverCache.once(url) (a promise of the first usable picture, for code that builds DOM by hand).
import Vue from 'vue'
import { AbsLogger } from '@/plugins/capacitor'

const DB_NAME = 'abs-cover-cache'
const MAX_BYTES = 500 * 1024 * 1024
const MAX_PARALLEL = 4

const COVER_URL = /\/api\/items\/([^/?#]+)\/cover(?:\?([^#]*))?/

// Three sizes per book. 'card' (500 px) is for shelves, grids and lists, where light decoding keeps scrolling
// smooth; 'mid' (1000 px) is for the hero, the book page and other large covers; 'full' is the original, for
// full-screen and player views. The 'mid' copy keeps the plain item id as its key (older versions saved only that).
const TIERS = {
  card: { suffix: '#500', width: 500 },
  mid: { suffix: '', width: 1000 },
  full: { suffix: '#full', width: 0 }
}
// Which saved size to show, in order of preference, when the wanted one is not saved yet
const PREFERENCE = {
  card: ['card', 'mid', 'full'],
  mid: ['mid', 'full', 'card'],
  full: ['full', 'mid', 'card']
}
const keyFor = (id, tier) => id + TIERS[tier || 'card'].suffix
const normalizeTier = (tier) => (TIERS[tier] ? tier : 'card')

// Decode base64 into bytes, and only accept real images: a stale Cloudflare session can answer with an
// HTML login page, which must never be saved as a cover.
function toImageBlob(base64) {
  if (typeof base64 !== 'string' || base64.length < 100) return null
  const bin = atob(base64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  let type = null
  if (bytes[0] === 0xff && bytes[1] === 0xd8) type = 'image/jpeg'
  else if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) type = 'image/png'
  else if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) type = 'image/gif'
  else if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) type = 'image/webp'
  if (!type) return null
  return new Blob([bytes], { type })
}

function reqAsPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

class CoverCache {
  constructor(context) {
    this.context = context
    this.dbPromise = null
    this.index = null // key -> { ts, size, lastUsed }
    this.indexPromise = null
    this.objectUrls = new Map() // key -> { stamp, url } blob URLs handed out this session
    this.inflight = new Map() // "key|ts" -> promise of a copy being downloaded
    this.active = 0
    this.waiters = []
    // Read the list of saved covers right away, so the first screen can use it without waiting
    this.loadIndex().catch(() => {})
  }

  // The item id, ts stamp and whether the full-quality original was asked for (raw=1), or null for anything
  // that is not a server cover (placeholders, local files)
  parse(url) {
    const m = COVER_URL.exec(url || '')
    if (!m) return null
    const params = new URLSearchParams(m[2] || '')
    return { id: decodeURIComponent(m[1]), ts: params.get('ts') || '', raw: params.get('raw') === '1' }
  }

  openDb() {
    if (this.dbPromise) return this.dbPromise
    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('no indexedDB'))
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        db.createObjectStore('meta', { keyPath: 'id' })
        db.createObjectStore('blobs', { keyPath: 'id' })
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    }).catch((e) => {
      this.dbPromise = null
      throw e
    })
    return this.dbPromise
  }

  // Runs fn(transaction) and resolves with its result once the transaction has committed
  async tx(stores, mode, fn) {
    const db = await this.openDb()
    return new Promise((resolve, reject) => {
      const t = db.transaction(stores, mode)
      let result
      Promise.resolve(fn(t)).then((r) => (result = r), reject)
      t.oncomplete = () => resolve(result)
      t.onerror = () => reject(t.error)
      t.onabort = () => reject(t.error)
    })
  }

  loadIndex() {
    if (this.index) return Promise.resolve(this.index)
    if (this.indexPromise) return this.indexPromise
    this.indexPromise = this.tx(['meta'], 'readonly', (t) => reqAsPromise(t.objectStore('meta').getAll()))
      .then((rows) => {
        if (!this.index) this.index = new Map(rows.map((r) => [r.id, { ts: r.ts, size: r.size, lastUsed: r.lastUsed }]))
        return this.index
      })
      .catch((e) => {
        this.indexPromise = null
        throw e
      })
    return this.indexPromise
  }

  /** An object URL for the saved copy stored under `key`, or null if there is none (or it cannot be read). */
  async objectUrlFor(key) {
    try {
      const index = await this.loadIndex()
      const meta = index.get(key)
      if (!meta) return null
      const stamp = `${meta.ts}|${meta.size}`
      const handed = this.objectUrls.get(key)
      if (handed && handed.stamp === stamp) return handed.url
      const row = await this.tx(['blobs'], 'readonly', (t) => reqAsPromise(t.objectStore('blobs').get(key)))
      if (!row || !row.blob) return null
      const objectUrl = URL.createObjectURL(row.blob)
      if (handed) URL.revokeObjectURL(handed.url)
      this.objectUrls.set(key, { stamp, url: objectUrl })
      meta.lastUsed = Date.now()
      this.tx(['meta'], 'readwrite', (t) => t.objectStore('meta').put({ id: key, ...meta })).catch(() => {})
      return objectUrl
    } catch (e) {
      console.warn('[coverCache] could not read saved cover', e)
      return null
    }
  }

  /** Any saved copy for the cover at `url` (the lightest one first), or null. Used for colour sampling. */
  async fallbackUrl(url) {
    const parsed = this.parse(url)
    if (!parsed) return null
    for (const tier of ['card', 'mid', 'full']) {
      const saved = await this.objectUrlFor(keyFor(parsed.id, tier))
      if (saved) return saved
    }
    return null
  }

  /** Drop the saved copies of a cover that turned out to be unreadable, so they are downloaded again. */
  async forget(url) {
    const parsed = this.parse(url)
    if (!parsed) return
    try {
      const index = await this.loadIndex()
      const keys = Object.keys(TIERS).map((tier) => keyFor(parsed.id, tier))
      keys.forEach((key) => {
        index.delete(key)
        const handed = this.objectUrls.get(key)
        if (handed) {
          URL.revokeObjectURL(handed.url)
          this.objectUrls.delete(key)
        }
      })
      await this.tx(['meta', 'blobs'], 'readwrite', (t) => {
        keys.forEach((key) => {
          t.objectStore('meta').delete(key)
          t.objectStore('blobs').delete(key)
        })
      })
    } catch (e) {}
  }

  // At most MAX_PARALLEL downloads at once; the rest wait their turn
  async withSlot(fn) {
    while (this.active >= MAX_PARALLEL) await new Promise((resolve) => this.waiters.push(resolve))
    this.active++
    try {
      return await fn()
    } finally {
      this.active--
      const next = this.waiters.shift()
      if (next) next()
    }
  }

  // Downloads and saves one copy of a cover (once, however many cards ask for it at the same time)
  fetchCopy(parsed, tier) {
    const key = keyFor(parsed.id, tier)
    const flightKey = `${key}|${parsed.ts}`
    if (this.inflight.has(flightKey)) return this.inflight.get(flightKey)
    const promise = this.withSlot(() => this.download(parsed, tier)).finally(() => this.inflight.delete(flightKey))
    this.inflight.set(flightKey, promise)
    return promise
  }

  async download({ id, ts }, tier) {
    const nativeHttp = this.context?.app?.$nativeHttp || (typeof window !== 'undefined' ? window.$nuxt?.$nativeHttp : null)
    if (!nativeHttp) throw new Error('not ready')
    const full = tier === 'full'
    const path = full ? `/api/items/${id}/cover?raw=1` : `/api/items/${id}/cover?width=${TIERS[tier].width}&format=jpeg`
    const base64 = await nativeHttp.get(path, { responseType: 'blob', connectTimeout: 10000, readTimeout: full ? 40000 : 20000 })
    const blob = toImageBlob(base64)
    if (!blob) throw new Error('response was not an image')
    await this.saveCopy(keyFor(id, tier), ts, blob)
  }

  async saveCopy(key, ts, blob) {
    const index = await this.loadIndex()
    await this.tx(['meta', 'blobs'], 'readwrite', (t) => {
      t.objectStore('blobs').put({ id: key, blob })
      t.objectStore('meta').put({ id: key, ts, size: blob.size, lastUsed: Date.now() })
    })
    index.set(key, { ts, size: blob.size, lastUsed: Date.now() })
    this.trim().catch(() => {})
  }

  // Makes the 500 px copy from a bigger copy already on the phone: no network request. One at a time, because
  // decoding a large cover takes real memory.
  deriveCard(parsed) {
    const cardKey = keyFor(parsed.id, 'card')
    const flightKey = `${cardKey}|${parsed.ts}`
    if (this.inflight.has(flightKey)) return this.inflight.get(flightKey)
    const run = async () => {
      const index = await this.loadIndex()
      let source = null
      for (const tier of ['mid', 'full']) {
        const meta = index.get(keyFor(parsed.id, tier))
        if (meta && (!parsed.ts || meta.ts === parsed.ts)) {
          source = { key: keyFor(parsed.id, tier), meta }
          break
        }
      }
      if (!source) throw new Error('no bigger copy to shrink')
      const row = await this.tx(['blobs'], 'readonly', (t) => reqAsPromise(t.objectStore('blobs').get(source.key)))
      if (!row || !row.blob) throw new Error('bigger copy unreadable')
      const width = TIERS.card.width
      let bitmap
      try {
        bitmap = await createImageBitmap(row.blob, { resizeWidth: width, resizeQuality: 'medium' })
      } catch (e) {
        bitmap = await createImageBitmap(row.blob)
      }
      let blob = row.blob
      try {
        if (bitmap.width > width) {
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = Math.max(1, Math.round((bitmap.height * width) / bitmap.width))
          canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
          const out = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
          if (!out) throw new Error('could not encode the 500 px copy')
          blob = out
          canvas.width = canvas.height = 0
        }
      } finally {
        if (bitmap.close) bitmap.close()
      }
      await this.saveCopy(cardKey, source.meta.ts, blob)
    }
    const prev = this.deriveChain || Promise.resolve()
    const promise = prev.catch(() => {}).then(run)
    this.deriveChain = promise
    const tracked = promise.finally(() => this.inflight.delete(flightKey))
    this.inflight.set(flightKey, tracked)
    return tracked
  }

  /**
   * Call when a cover loaded from the live URL (the saved copy was not available): saves a copy for next time.
   */
  async remember(url, tier) {
    const parsed = this.parse(url)
    if (!parsed) return
    const wanted = parsed.raw ? 'full' : normalizeTier(tier)
    try {
      const index = await this.loadIndex()
      const meta = index.get(keyFor(parsed.id, wanted))
      if (meta && (!parsed.ts || meta.ts === parsed.ts)) return // already saved
    } catch (e) {
      return
    }
    this.fetchCopy(parsed, wanted).catch((e) => console.warn('[coverCache] could not save cover', parsed.id, e?.message || e))
  }

  /**
   * Finds the picture for the server cover at `url` and passes it to `callback`: the saved copy straight
   * away when there is one, otherwise a freshly saved copy, otherwise the live URL. The callback can run a
   * second time with a better copy (the original once it has arrived, or a newer version when the cover
   * changed on the server). Anything that is not a server cover (placeholder, local file) is passed through
   * at once. Returns a function that stops further callbacks.
   */
  use(url, callback, tier) {
    let stopped = false
    const set = (src) => {
      if (!stopped) callback(src)
    }
    const stop = () => {
      stopped = true
    }
    const parsed = this.parse(url)
    if (!parsed) {
      set(url)
      return stop
    }
    ;(async () => {
      const wanted = parsed.raw ? 'full' : normalizeTier(tier)
      let index = new Map()
      try {
        index = await this.loadIndex()
      } catch (e) {}

      // Show what is saved already, in the size this screen wants (any other saved size stands in, in the order
      // of PREFERENCE). Then work out what still has to be made: the wanted size when it is missing, or a newer
      // version when the server's `ts` says the cover changed.
      let shownTier = null
      for (const t of PREFERENCE[wanted]) {
        if (!index.get(keyFor(parsed.id, t))) continue
        const saved = await this.objectUrlFor(keyFor(parsed.id, t))
        if (saved) {
          set(saved)
          shownTier = t
          break
        }
      }

      if (shownTier) {
        const shownMeta = index.get(keyFor(parsed.id, shownTier))
        const stale = !!parsed.ts && shownMeta.ts !== parsed.ts
        let job = null // null: nothing to do; 'net': download the wanted size; 'local': shrink a saved copy
        if (stale) job = 'net'
        else if (shownTier !== wanted) {
          if (wanted === 'card') job = 'local'
          else if (wanted === 'full' || shownTier === 'card') job = 'net' // 'mid' is happy with the original
        }
        if (!job) return
        const done = job === 'local' ? this.deriveCard(parsed) : this.fetchCopy(parsed, wanted)
        done
          .then(() => this.objectUrlFor(keyFor(parsed.id, wanted)))
          .then((fresh) => fresh && set(fresh))
          .catch(() => {})
        return
      }

      // Nothing saved yet: download a copy and show that (one request, not two). There is no time limit of
      // our own here: a limit that also counted the wait in the download queue made the later covers on a
      // cold start give up and fetch the full-size cover as well, doubling the data. The request itself has
      // connect and read timeouts; on any failure the live URL is used instead.
      try {
        await this.fetchCopy(parsed, wanted)
        const saved = await this.objectUrlFor(keyFor(parsed.id, wanted))
        if (saved) return set(saved)
      } catch (e) {
        console.warn('[coverCache] using live cover', parsed.id, e?.message || e)
        this.logOnce(parsed.id, `could not save cover ${parsed.id}: ${e?.message || e}`)
      }
      this.logOnce(parsed.id, `no saved cover for ${parsed.id}, using the live URL`)
      set(url)
    })()
    return stop
  }

  // One line per cover per app start in Settings > Logs, so a bad start shows which covers fell back to the live URL
  logOnce(id, message) {
    if (!this.logged) this.logged = new Set()
    if (this.logged.has(id) || this.logged.size > 50) return
    this.logged.add(id)
    try {
      AbsLogger.info({ tag: 'covers', message })
    } catch (e) {}
  }

  /** A promise of the first picture `use()` finds for `url`. */
  once(url, tier) {
    return new Promise((resolve) => {
      let done = false
      this.use(
        url,
        (src) => {
          if (done) return
          done = true
          resolve(src)
        },
        tier
      )
    })
  }

  // Drop the least recently used copies until the total is under the cap
  async trim() {
    const index = await this.loadIndex()
    let total = 0
    index.forEach((m) => (total += m.size || 0))
    if (total <= MAX_BYTES) return
    const oldest = [...index.entries()].sort((a, b) => a[1].lastUsed - b[1].lastUsed)
    const drop = []
    for (const [key, m] of oldest) {
      if (total <= MAX_BYTES * 0.9) break
      total -= m.size || 0
      drop.push(key)
    }
    await this.tx(['meta', 'blobs'], 'readwrite', (t) => {
      drop.forEach((key) => {
        t.objectStore('meta').delete(key)
        t.objectStore('blobs').delete(key)
      })
    })
    drop.forEach((key) => {
      index.delete(key)
      const handed = this.objectUrls.get(key)
      if (handed) {
        URL.revokeObjectURL(handed.url)
        this.objectUrls.delete(key)
      }
    })
  }
}

let instance = null

// v-saved-cover="url" on an <img> sets its src; v-saved-cover.bg="url" sets a CSS background-image.
// The size defaults to 'card' (500 px); v-saved-cover:mid="url" asks for the 1000 px size (large covers).
const applySrc = (el, src, bg) => {
  if (bg) el.style.backgroundImage = src ? `url("${src}")` : ''
  else if (src) el.setAttribute('src', src)
  else el.removeAttribute('src')
}

function startCover(el, url, bg, tier) {
  stopCover(el)
  el.__coverUrl = url
  el.__coverTier = tier
  if (!url) return applySrc(el, '', bg)
  el.__coverStop = instance.use(url, (src) => applySrc(el, src, bg), tier)
}

function stopCover(el) {
  if (el.__coverStop) el.__coverStop()
  el.__coverStop = null
}

Vue.directive('saved-cover', {
  bind(el, binding) {
    const bg = !!binding.modifiers.bg
    // A saved copy that cannot be decoded: forget it and show the live cover instead
    if (!bg) {
      el.addEventListener('error', () => {
        const current = el.getAttribute('src')
        if (!current || !current.startsWith('blob:') || !el.__coverUrl) return
        instance.forget(el.__coverUrl)
        el.setAttribute('src', el.__coverUrl)
      })
    }
    startCover(el, binding.value, bg, binding.arg)
  },
  update(el, binding) {
    if (binding.value !== binding.oldValue || binding.arg !== el.__coverTier) startCover(el, binding.value, !!binding.modifiers.bg, binding.arg)
  },
  unbind(el) {
    stopCover(el)
  }
})

export default (context, inject) => {
  instance = new CoverCache(context)
  inject('coverCache', instance)
}
