import { app } from './app'

/* Searching all libraries at once, with one list of hits. NH source: enhancements.js "Search every library at once — one merged
   result list with a library badge per hit". It asks Audiobookshelf's own search, once per library. */

// Without NanoHive's features, or with this one switched off, only the library you are in
function librariesToSearch() {
  const { libraries, currentLibraryId } = app.store.state.libraries
  const everywhere = app.featuresOn() && app.store.state.nhSettings.crossLibrarySearch !== false && libraries.length > 1
  return everywhere ? libraries : libraries.filter((library) => library.id === currentLibraryId)
}

// NH source: nhGsNorm (enhancements.js:3937-3941), ported exactly
function plain(text) {
  let s = String(text || '').toLowerCase()
  try {
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  } catch (e) {
    // normalize() unsupported — fall back to the un-stripped lowercase string
  }
  return s.replace(/[^a-z0-9]+/g, ' ').trim()
}

// The same book, series or author in several libraries becomes one hit with its copies. NH source: enhancements.js:3965-3985
function together(hits, keyOf) {
  const rows = []
  const known = new Map()
  hits.forEach((hit) => {
    const key = keyOf(hit)
    let row = key && known.get(key)
    if (!row) {
      row = { ...hit, _copies: [] }
      rows.push(row)
      if (key) known.set(key, row)
    }
    row._copies.push(hit)
  })
  return rows
}

// What was found, in the words of the official search screen. Each hit knows its library when several were searched
export async function searchFor(text) {
  const libraries = librariesToSearch()
  const answers = await Promise.all(
    libraries.map((library) =>
      app.server.get(`/api/libraries/${library.id}/search?q=${text}`).catch((error) => {
        console.error('Search error', error)
        return null
      })
    )
  )
  const found = (kind) =>
    answers.flatMap((answer, i) => {
      const hits = answer?.[kind] || []
      if (libraries.length > 1) hits.forEach((hit) => Object.assign(hit, { _libraryName: libraries[i].name, _libraryId: libraries[i].id }))
      return hits
    })
  const about = (hit) => hit.libraryItem?.media?.metadata || {}
  return {
    bookResults: together(found('book'), (hit) => `${plain(about(hit).title)}|${plain(about(hit).authorName)}`),
    podcastResults: found('podcast'),
    episodeResults: found('episodes'),
    seriesResults: together(found('series'), (hit) => plain(hit.series?.name)),
    authorResults: together(found('authors'), (hit) => plain(hit.name)),
    narratorResults: found('narrators'),
    tagResults: found('tags')
  }
}

// Which library a hit is from, and its copies in the others. `of` is { library, copies: [{ id, library, go }] }
export const searchCopies = {
  always: true,
  wanted: (of) => !!of.library || (of.copies || []).length > 1,
  facts: {
    library: (me) => me.of.library || '',
    copies: (me) => (me.of.copies?.length > 1 ? me.of.copies.map(({ id, library, path }) => ({ id, library: library || '', path: path || '' })) : [])
  },
  act: (me) => ({ open: (id) => me.of.copies.find((copy) => copy.id === id)?.go() })
}
