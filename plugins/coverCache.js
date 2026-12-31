// Saved copies of server covers and of the authors' pictures. This is the FIRST place a cover is looked for, not a last resort:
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
//   * Authors' pictures follow the same rules, in the one size the server makes of them. It doesn't allow the phone to
//     keep them (no Cache-Control, unlike for covers), so without a copy all of them were loaded again on every visit.
//   * Pictures on screen are downloaded first. The rest of a page follows in the background, also after it was left, so
//     only the first visit ever has to wait. What nobody has scrolled to yet waits for a network that costs nothing.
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
const MAX_PARALLEL = 6
// Of those that nobody is looking at, fewer at once: then there is always room for the ones on screen
const MAX_UNSEEN = 2
// So many in a row without a picture mean that there is no connection right now, or a login page in the way
const MAX_FAILURES = 3
// How many covers, and how many pictures of authors, are made ready after a start: the ones used last
const READ_AHEAD = 200

const COVER_URL = /\/api\/items\/([^/?#]+)\/cover(?:\?([^#]*))?/
const AUTHOR_URL = /\/api\/authors\/([^/?#]+)\/image(?:\?([^#]*))?/
const AUTHOR = 'author:'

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
// Of an author there is only one size
const wantedTier = ({ author, raw }, tier) => {
  if (author) return 'card'
  if (raw) return 'full'
  return TIERS[tier] ? tier : 'card'
}

// On screen, or so close that it soon can be. A picture whose page was left is not
const NEAR = 400
function isNear(el) {
  if (!el.isConnected) return false
  const { top, bottom } = el.getBoundingClientRect()
  return bottom > -NEAR && top < window.innerHeight + NEAR
}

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
    this.index = null // key -> { ts, size, lastUsed, color }
    this.indexPromise = null
    this.objectUrls = new Map() // key -> { stamp, url } blob URLs handed out this session
    this.opening = new Map() // key -> promise of a blob URL being made
    this.inflight = new Map() // "key|version" -> { promise, askers, version } a copy being downloaded
    this.active = 0
    this.waiters = []
    this.failures = 0
    this.used = new Set() // keys whose last use still has to be written down
    // Read the list of saved covers right away, so the first screen can use it without waiting
    this.loadIndex().catch(() => {})
  }

  // The item id, ts stamp and whether the full-quality original was asked for (raw=1), or null for anything
  // that is not a server cover (placeholders, local files). For an author's picture also the author's id.
  // `version` is what a downloaded copy is saved as. An address without a ts takes any saved copy, and can say
  // which version it was made for (known=…), so that the pages that do have a ts don't load the same cover again
  parse(url) {
    const cover = COVER_URL.exec(url || '')
    const m = cover || AUTHOR_URL.exec(url || '')
    if (!m) return null
    const id = decodeURIComponent(m[1])
    const params = new URLSearchParams(m[2] || '')
    const ts = params.get('ts') || ''
    const version = ts || params.get('known') || ''
    return cover ? { id, ts, version, raw: params.get('raw') === '1' } : { id: AUTHOR + id, ts, version, raw: false, author: id }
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
        if (!this.index) this.index = new Map(rows.map(({ id, ...meta }) => [id, meta]))
        return this.index
      })
      .catch((e) => {
        this.indexPromise = null
        throw e
      })
    return this.indexPromise
  }

  // Reads a saved picture. Everything asked for at the same moment, such as a page full of pictures, shares one
  // transaction: with one for each picture, the reading alone took several times as long
  async readBlob(key) {
    const db = await this.openDb()
    let request = null
    try {
      request = this.blobs && this.blobs.get(key)
    } catch (e) {} // that transaction has ended
    if (!request) {
      this.blobs = db.transaction('blobs', 'readonly').objectStore('blobs')
      request = this.blobs.get(key)
    }
    const row = await reqAsPromise(request)
    return (row && row.blob) || null
  }

  // Notes when a copy was used, for trim(). Written a little later and all together, not while a page is opening
  noteUse(key) {
    this.used.add(key)
    if (this.noteTimer) return
    this.noteTimer = setTimeout(() => {
      this.noteTimer = null
      const keys = [...this.used]
      this.used.clear()
      this.tx(['meta'], 'readwrite', (t) => {
        keys.forEach((key) => {
          const meta = this.index.get(key)
          if (meta) t.objectStore('meta').put({ id: key, ...meta })
        })
      }).catch(() => {})
    }, 3000)
  }

  /** An object URL for the saved copy stored under `key`, or null if there is none (or it cannot be read). */
  async objectUrlFor(key, { ahead = false } = {}) {
    try {
      const index = await this.loadIndex()
      const meta = index.get(key)
      if (!meta) return null
      const stamp = `${meta.ts}|${meta.size}`
      const handed = this.objectUrls.get(key)
      if (handed && handed.stamp === stamp) return handed.url
      const opening = `${key}|${stamp}`
      if (!this.opening.has(opening)) this.opening.set(opening, this.openCopy(key, stamp, meta, ahead).finally(() => this.opening.delete(opening)))
      return await this.opening.get(opening)
    } catch (e) {
      console.warn('[coverCache] could not read saved cover', e)
      return null
    }
  }

  async openCopy(key, stamp, meta, ahead) {
    const blob = await this.readBlob(key)
    if (!blob) return null
    const url = this.handOut(key, stamp, blob)
    if (!ahead) {
      meta.lastUsed = Date.now()
      this.noteUse(key)
    }
    return url
  }

  /** Gets saved pictures ready before anyone asks for them, so that not even the first visit after a start waits for the storage. */
  async readAhead() {
    try {
      const index = await this.loadIndex()
      const keys = [...index.keys()].sort((a, b) => index.get(b).lastUsed - index.get(a).lastUsed)
      const isAuthor = (key) => key.startsWith(AUTHOR)
      const next = [keys.filter((key) => !isAuthor(key)), keys.filter(isAuthor)].flatMap((some) => some.slice(0, READ_AHEAD))
      await Promise.all(next.map((key) => this.objectUrlFor(key, { ahead: true })))
    } catch (e) {}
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

  // The key and the index entry of the saved copy of exactly this version of a picture, whatever its size
  async entryOf(url) {
    const parsed = this.parse(url)
    if (!parsed) return null
    const index = await this.loadIndex()
    const isIt = (meta) => meta && (!parsed.ts || meta.ts === parsed.ts)
    const key = ['card', 'mid', 'full'].map((tier) => keyFor(parsed.id, tier)).find((key) => isIt(index.get(key)))
    return key ? { key, meta: index.get(key) } : null
  }

  /** The average color of a cover, if it was worked out before. It is kept with the saved copy, so a new cover starts without one. */
  async colorOf(url) {
    const entry = await this.entryOf(url).catch(() => null)
    return entry?.meta.color || null
  }

  // `from` is the picture it was worked out from. A newer one can have taken its place since then
  async rememberColor(url, color, from) {
    const entry = await this.entryOf(url).catch(() => null)
    if (!entry || this.objectUrls.get(entry.key)?.url !== from) return
    entry.meta.color = color
    this.noteUse(entry.key)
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

  // Starts what is waiting. What is on screen goes first: pictures further down or on a page that was left must not hold
  // up the ones someone is looking at. Those are loaded only while the network costs nothing
  startWaiting() {
    while (this.waiters.length && this.active < MAX_PARALLEL) {
      const first = this.waiters.findIndex(({ askers }) => askers.some((isWanted) => isWanted()))
      if (first < 0 && (this.active >= MAX_UNSEEN || !this.isNetworkFree())) return
      const [job] = this.waiters.splice(Math.max(first, 0), 1)
      this.active++
      job.start().finally(() => {
        this.active--
        this.startWaiting()
      })
    }
  }

  // After scrolling, others are on screen
  startWaitingSoon() {
    if (this.soon || !this.waiters.length) return
    this.soon = setTimeout(() => {
      this.soon = null
      this.startWaiting()
    }, 80)
  }

  // Without a connection there is no point in asking for hundreds of pictures that nobody is looking at. The next visit
  // to their page asks again
  dropUnseen() {
    const unseen = this.waiters.filter(({ askers }) => !askers.some((isWanted) => isWanted()))
    this.waiters = this.waiters.filter((job) => !unseen.includes(job))
    unseen.forEach((job) => job.fail(new Error('no connection')))
  }

  // The download of this copy that is on its way already. Any version will do for somebody who doesn't ask for one,
  // and one without a version is the newest there is
  findDownload(key, version) {
    const same = this.inflight.get(`${key}|${version}`)
    if (same) return same
    if (!version) return [...this.inflight].find(([flightKey]) => flightKey.startsWith(`${key}|`))?.[1]
    const unnamed = this.inflight.get(`${key}|`)
    if (unnamed) {
      unnamed.version = version
      this.inflight.set(`${key}|${version}`, unnamed)
    }
    return unnamed
  }

  // Downloads and saves one copy of a cover (once, however many cards ask for it at the same time)
  fetchCopy(parsed, tier, isWanted = () => true) {
    const key = keyFor(parsed.id, tier)
    const known = this.findDownload(key, parsed.version)
    if (known) {
      known.askers.push(isWanted)
      // It may be waiting in the background
      this.startWaiting()
      return known.promise
    }
    const job = { askers: [isWanted], version: parsed.version }
    const server = this.serverId()
    job.promise = new Promise((resolve, reject) => {
      job.fail = reject
      job.start = async () => {
        try {
          // Its turn can come after somebody has switched to another server
          if (server !== this.serverId()) throw new Error('from another server')
          resolve(await this.download(parsed, tier, job))
          this.failures = 0
        } catch (e) {
          reject(e)
          // Only this one is missing on the server. Anything else may well happen to all of them
          if (e?.status >= 400 && e.status < 500 && e.status !== 429) return
          if (++this.failures < MAX_FAILURES) return
          this.failures = 0
          this.dropUnseen()
        }
      }
    }).finally(() => {
      for (const [flightKey, one] of this.inflight) if (one === job) this.inflight.delete(flightKey)
    })
    this.inflight.set(`${key}|${job.version}`, job)
    this.waiters.push(job)
    this.startWaiting()
    return job.promise
  }

  /**
   * Saves the pictures at `urls` that aren't on the phone yet, in the background: the ones of a page that nobody has
   * scrolled to. Only while the network costs nothing. The addresses can be without the server.
   */
  async saveAhead(urls) {
    try {
      if (!this.isNetworkFree()) return
      for (const url of urls) {
        const parsed = this.parse(url)
        // Another size will do, the right one is made from it on the phone
        if (!parsed || (await this.entryOf(url))) continue
        // One that can't be loaded is asked for again when someone looks at it
        this.fetchCopy(parsed, 'card', () => false).catch(() => {})
      }
    } catch (e) {}
  }

  serverId() {
    return this.context?.store?.state.user?.serverConnectionConfig?.id
  }

  // Not one where every megabyte counts, such as most mobile data
  isNetworkFree() {
    return this.context?.store?.state.isNetworkUnmetered !== false
  }

  async download({ id, author }, tier, job) {
    const nativeHttp = this.context?.app?.$nativeHttp || (typeof window !== 'undefined' ? window.$nuxt?.$nativeHttp : null)
    if (!nativeHttp) throw new Error('not ready')
    const full = tier === 'full'
    let path = full ? `/api/items/${id}/cover?raw=1` : `/api/items/${id}/cover?width=${TIERS[tier].width}&format=jpeg`
    // The size the server sends when none is asked for, so it has it ready from before
    if (author) path = `/api/authors/${author}/image?width=400&format=webp`
    const base64 = await nativeHttp.get(path, { responseType: 'blob', connectTimeout: 10000, readTimeout: full ? 40000 : 20000 })
    const blob = toImageBlob(base64)
    if (!blob) throw new Error('response was not an image')
    const key = keyFor(id, tier)
    const { version, askers } = job
    const saving = this.saveCopy(key, version, blob)
    if (!askers.some((isWanted) => isWanted())) return saving
    // Someone is looking: shown from memory at once, without the way through the storage and back
    await this.loadIndex()
    this.handOut(key, `${version}|${blob.size}`, blob)
    saving.catch((e) => console.warn('[coverCache] could not save cover', id, e?.message || e))
  }

  async saveCopy(key, ts, blob) {
    const index = await this.loadIndex()
    const meta = { ts, size: blob.size, lastUsed: Date.now() }
    index.set(key, meta)
    try {
      await this.tx(['meta', 'blobs'], 'readwrite', (t) => {
        t.objectStore('blobs').put({ id: key, blob })
        t.objectStore('meta').put({ id: key, ...meta })
      })
    } catch (e) {
      if (index.get(key) === meta) index.delete(key)
      throw e
    }
    this.trim().catch(() => {})
  }

  handOut(key, stamp, blob) {
    const before = this.objectUrls.get(key)
    const url = URL.createObjectURL(blob)
    // An <img> that has just been given the old one may not have loaded it yet
    if (before) setTimeout(() => URL.revokeObjectURL(before.url), 60000)
    this.objectUrls.set(key, { stamp, url })
    return url
  }

  // Makes the 500 px copy from a bigger copy already on the phone: no network request. One at a time, because
  // decoding a large cover takes real memory.
  deriveCard(parsed) {
    const cardKey = keyFor(parsed.id, 'card')
    const flightKey = `${cardKey}|${parsed.version}`
    if (this.inflight.has(flightKey)) return this.inflight.get(flightKey).promise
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
      // Decode at the saved size to learn its real width: a copy that is already 500 px or less is kept as is
      const bitmap = await createImageBitmap(row.blob)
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
    this.inflight.set(flightKey, { promise: tracked, askers: [] })
    return tracked
  }

  /**
   * Call when a cover loaded from the live URL (the saved copy was not available): saves a copy for next time.
   */
  async remember(url, tier) {
    const parsed = this.parse(url)
    if (!parsed) return
    const wanted = wantedTier(parsed, tier)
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
   * at once. Returns a function that stops further callbacks. `isWanted` says whether the picture is on screen
   * right now; without it, it counts as wanted.
   */
  use(url, callback, tier, isWanted) {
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
      const wanted = wantedTier(parsed, tier)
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
        const done = job === 'local' ? this.deriveCard(parsed) : this.fetchCopy(parsed, wanted, isWanted)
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
        await this.fetchCopy(parsed, wanted, isWanted)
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
  el.__coverStop = instance.use(url, (src) => applySrc(el, src, bg), tier, () => isNear(el))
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
  // Once the first page had its turn
  if (window.onNuxtReady) window.onNuxtReady(() => setTimeout(() => instance.readAhead(), 1500))
  // What the queue may start depends on what is on screen and on the network
  const lookAgain = () => instance.startWaitingSoon()
  document.addEventListener('scroll', lookAgain, { capture: true, passive: true })
  window.addEventListener('resize', lookAgain)
  context.store?.watch((state) => state.isNetworkUnmetered, lookAgain)
}
