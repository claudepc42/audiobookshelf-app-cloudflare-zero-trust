// Saved copies of the server answers that fill pages. A page opened before shows its saved copy AT ONCE; the
// server is still asked, and if the answer differs it is handed to whoever is watching that key, so the page
// swaps in the new data. In a dead zone the saved copy simply stays.
//
// The copies are on the phone's storage, so they are still there after the app was closed, and they never expire. The
// ones used last are kept in memory as well while the app is open: reading the storage takes a moment, and for that
// moment a page was blank each time it was opened.
//
// Entries are keyed by server, user and request path, so one account never sees another's data.
// Only the paths in CACHEABLE are saved. Search, listening position (/api/me/progress), sign-in and the
// NanoHive backend are deliberately not.

export const MAX_BYTES = 50 * 1024 * 1024
export const MAX_IN_MEMORY = 12 * 1024 * 1024
const DB_NAME = 'abs-page-cache'

const CACHEABLE = [
  /^\/api\/libraries\/[^/?]+\/(items|series|collections|playlists|authors|narrators|recent-episodes|stats)(\?|$)/,
  /^\/api\/libraries\/[^/?]+\?include=filterdata$/,
  /^\/api\/(series|collections|playlists|items)\/[^/?]+(\?|$)/,
  /^\/api\/me\/listening-stats(\?|$)/
]

export const isCacheable = (url) => CACHEABLE.some((re) => re.test(url))

// A reply that means "couldn't get an answer", as opposed to the server saying no
export const canUseSavedCopy = (error) => {
  if (error?.isDeadSession || error?.isLoggedOut) return false
  return !error?.status || error.status === 429 || error.status >= 500
}

const reqAsPromise = (req) =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })

// Two object stores: 'meta' (size and last use, read in full when trimming) and 'data' (the JSON text)
export function createIdbStorage() {
  let dbPromise = null
  const open = () => {
    if (dbPromise) return dbPromise
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        req.result.createObjectStore('meta', { keyPath: 'key' })
        req.result.createObjectStore('data')
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    }).catch((e) => {
      dbPromise = null
      throw e
    })
    return dbPromise
  }
  const store = async (name, mode) => (await open()).transaction(name, mode).objectStore(name)

  return {
    async get(key) {
      return reqAsPromise((await store('data', 'readonly')).get(key))
    },
    async put(key, text) {
      await reqAsPromise((await store('data', 'readwrite')).put(text, key))
      await reqAsPromise((await store('meta', 'readwrite')).put({ key, size: text.length, used: Date.now() }))
    },
    async remove(key) {
      await reqAsPromise((await store('data', 'readwrite')).delete(key))
      await reqAsPromise((await store('meta', 'readwrite')).delete(key))
    },
    async list() {
      return reqAsPromise((await store('meta', 'readonly')).getAll())
    }
  }
}

export function createResponseCache({ storage, maxBytes = MAX_BYTES, maxInMemory = MAX_IN_MEMORY, onSavedCopyUsed = () => {} }) {
  let writesSinceTrim = 0
  // Key -> text, the one used last at the end
  const memory = new Map()
  let inMemory = 0
  // Counts what was removed, so a copy that was still being read at that moment doesn't come back
  let removals = 0
  const watchers = new Map()
  // A newer answer that arrived before its page started watching (pages that load before they are drawn)
  const latest = new Map()

  const forget = (key) => {
    if (!memory.has(key)) return
    inMemory -= memory.get(key).length
    memory.delete(key)
  }

  const keepInMemory = (key, text) => {
    forget(key)
    // One huge answer must not push out all the others
    if (text.length > maxInMemory / 4) return
    memory.set(key, text)
    inMemory += text.length
    for (const oldest of memory.keys()) {
      if (inMemory <= maxInMemory) break
      forget(oldest)
    }
  }

  const readText = async (key) => {
    const known = memory.get(key)
    if (known) {
      keepInMemory(key, known)
      return known
    }
    const before = removals
    const text = await storage.get(key)
    // A newer one may have been saved in the meantime, or this one removed
    if (text && before === removals && !memory.has(key)) keepInMemory(key, text)
    return text
  }

  const read = async (key) => {
    try {
      const text = await readText(key)
      return text ? { text, data: JSON.parse(text) } : null
    } catch (e) {
      return null
    }
  }

  const remove = (key) => {
    removals++
    forget(key)
    return storage.remove(key)
  }

  // Each watcher gets its own object: pages add their own fields to what they are given
  const deliver = (callback, text) => {
    try {
      callback(JSON.parse(text))
    } catch (e) {
      console.warn('[responseCache] Failed to apply newer data', e)
    }
  }

  const trim = async () => {
    const rows = await storage.list()
    let total = rows.reduce((sum, row) => sum + row.size, 0)
    rows.sort((a, b) => a.used - b.used)
    for (const row of rows) {
      if (total <= maxBytes) break
      await storage.remove(row.key)
      total -= row.size
    }
  }

  const save = async (key, text) => {
    keepInMemory(key, text)
    try {
      await storage.put(key, text)
      if (++writesSinceTrim >= 20) {
        writesSinceTrim = 0
        await trim()
      }
    } catch (e) {
      console.warn('[responseCache] Failed to save', e)
    }
  }

  return {
    /**
     * @param {string} key - server, user and path
     * @param {Promise} request - the live request, already sent
     * @returns the saved copy if there is one, otherwise the live answer
     */
    fetch(key, request) {
      latest.delete(key)
      const saved = read(key)

      request.then(
        async (data) => {
          // Text is taken now, before the page gets the object and adds its own fields to it
          const text = data && typeof data === 'object' ? JSON.stringify(data) : null
          if (!text) return
          const previous = await saved
          // Saved before anyone is told, so a page that reloads itself reads the new copy
          await save(key, text)
          if (!previous || previous.text === text) return
          latest.set(key, text)
          for (const callback of watchers.get(key) || []) deliver(callback, text)
        },
        async (error) => {
          // Gone on the server: don't bring it back from the saved copy later
          if (error?.status === 404) remove(key).catch(() => {})
          else if (canUseSavedCopy(error) && (await saved)) onSavedCopyUsed()
        }
      )

      return saved.then((copy) => (copy ? copy.data : request))
    },

    /** Calls back with newer data for `key` whenever it arrives. Returns a function that stops watching. */
    watch(key, callback) {
      if (!watchers.has(key)) watchers.set(key, new Set())
      watchers.get(key).add(callback)
      if (latest.has(key)) deliver(callback, latest.get(key))
      return () => {
        watchers.get(key)?.delete(callback)
        if (!watchers.get(key)?.size) watchers.delete(key)
      }
    },

    /** Something small that a page worked out from the answers, kept the same way: null when there is none yet */
    async result(key) {
      return (await read(key))?.data ?? null
    },
    saveResult(key, value) {
      return save(key, JSON.stringify(value))
    },

    /**
     * Reads the copies whose keys start with `prefix` into memory, the ones used last first, so that not even the
     * first visit after a start has to wait for the storage.
     */
    async readAhead(prefix) {
      try {
        const rows = (await storage.list()).filter((row) => row.key.startsWith(prefix)).sort((a, b) => b.used - a.used)
        for (const { key, size } of rows) {
          if (inMemory + size > maxInMemory) break
          if (size <= maxInMemory / 4) await readText(key)
        }
      } catch (e) {
        console.warn('[responseCache] Failed to read ahead', e)
      }
    },

    async removeServer(serverId) {
      try {
        removals++
        for (const key of [...memory.keys()]) {
          if (key.startsWith(`${serverId}|`)) forget(key)
        }
        const rows = await storage.list()
        for (const row of rows) {
          if (row.key.startsWith(`${serverId}|`)) await remove(row.key)
        }
      } catch (e) {
        console.warn('[responseCache] Failed to remove server entries', e)
      }
    }
  }
}
