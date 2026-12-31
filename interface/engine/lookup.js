import { app } from './app'

/* Sites to look a book up at: Goodreads plus a local one for each language, or those you picked. NH source: NH_BOOK_SITES
   (enhancements.js:3118-3144). `url` gets what is searched for at its end; `langs` says who sees it by default. The ids are
   saved in your settings (bookSites). */
export const SITES = [
  { id: 'goodreads', name: 'Goodreads', langs: ['*'], url: 'https://www.goodreads.com/search?q=' },
  { id: 'storygraph', name: 'StoryGraph', langs: ['*'], url: 'https://app.thestorygraph.com/browse?search_term=' },
  { id: 'openlibrary', name: 'Open Library', langs: ['*'], url: 'https://openlibrary.org/search?q=' },
  { id: 'lubimyczytac', name: 'Lubimyczytać', langs: ['pl'], url: 'https://lubimyczytac.pl/szukaj/ksiazki?phrase=' },
  { id: 'lovelybooks', name: 'LovelyBooks', langs: ['de'], url: 'https://www.lovelybooks.de/suche/?searchTerm=' },
  { id: 'babelio', name: 'Babelio', langs: ['fr'], url: 'https://www.babelio.com/resrecherche.php?Recherche=' },
  { id: 'casadellibro', name: 'Casa del Libro', langs: ['es'], url: 'https://www.casadellibro.com/busqueda-generica?busqueda=' },
  { id: 'hebban', name: 'Hebban', langs: ['nl'], url: 'https://www.hebban.nl/zoeken?q=' },
  { id: 'databazeknih', name: 'Databáze knih', langs: ['cs'], url: 'https://www.databazeknih.cz/search?q=' },
  { id: 'moly', name: 'Moly', langs: ['hu'], url: 'https://moly.hu/kereses?q=' },
  { id: 'livelib', name: 'LiveLib', langs: ['ru'], url: 'https://www.livelib.ru/find/' },
  { id: 'bookmeter', name: 'Bookmeter', langs: ['ja'], url: 'https://bookmeter.com/search?keyword=' },
  { id: 'douban', name: 'Douban', langs: ['zh'], url: 'https://search.douban.com/book/subject_search?search_text=' },
  { id: 'kitap1000', name: '1000Kitap', langs: ['tr'], url: 'https://1000kitap.com/arama?q=' },
  { id: 'amazon_com', name: 'Amazon.com', langs: ['en'], url: 'https://www.amazon.com/s?i=stripbooks&k=' },
  { id: 'amazon_uk', name: 'Amazon.co.uk', langs: ['en'], url: 'https://www.amazon.co.uk/s?i=stripbooks&k=' },
  { id: 'amazon_de', name: 'Amazon.de', langs: ['de'], url: 'https://www.amazon.de/s?i=stripbooks&k=' },
  { id: 'amazon_pl', name: 'Amazon.pl', langs: ['pl'], url: 'https://www.amazon.pl/s?i=stripbooks&k=' },
  { id: 'amazon_fr', name: 'Amazon.fr', langs: ['fr'], url: 'https://www.amazon.fr/s?i=stripbooks&k=' },
  { id: 'amazon_es', name: 'Amazon.es', langs: ['es'], url: 'https://www.amazon.es/s?i=stripbooks&k=' },
  { id: 'amazon_it', name: 'Amazon.it', langs: ['it'], url: 'https://www.amazon.it/s?i=stripbooks&k=' },
  { id: 'amazon_nl', name: 'Amazon.nl', langs: ['nl'], url: 'https://www.amazon.nl/s?i=stripbooks&k=' },
  { id: 'amazon_jp', name: 'Amazon.co.jp', langs: ['ja'], url: 'https://www.amazon.co.jp/s?i=stripbooks&k=' },
  { id: 'amazon_br', name: 'Amazon.com.br', langs: ['pt'], url: 'https://www.amazon.com.br/s?i=stripbooks&k=' },
  { id: 'audible', name: 'Audible', langs: ['*'], url: 'https://www.audible.com/search?keywords=' }
]

// Their logos come with the app (static/booksites), so they are there without a signal too. A site without one gets a letter
const LOGOS = ['amazon_br', 'amazon_com', 'amazon_de', 'amazon_es', 'amazon_fr', 'amazon_it', 'amazon_jp', 'amazon_nl', 'amazon_pl', 'amazon_uk', 'audible', 'babelio', 'bookmeter', 'casadellibro', 'databazeknih', 'douban', 'goodreads', 'hebban', 'kitap1000', 'livelib', 'lovelybooks', 'lubimyczytac', 'moly', 'openlibrary', 'storygraph']
export const logoOf = (site) => (LOGOS.includes(site) ? `/booksites/${site}.png` : '')

// Goodreads plus the biggest local book community of your language. One made for it (Lubimyczytać, Babelio …) goes before
// that language's Amazon. NH source: nhBookSitesDefault(), enhancements.js:3150-3159
export function defaultSites() {
  const lang = app.language.split('-')[0].toLowerCase()
  const local = SITES.filter((site) => site.langs.includes(lang))
  const best = local.find((site) => !site.id.startsWith('amazon')) || local[0]
  return ['goodreads', ...(best ? [best.id] : [])]
}

// None at all is a choice too, and something else than never having chosen
export const chosenSites = () => {
  const { bookSites } = app.store.state.nhSettings
  return Array.isArray(bookSites) ? bookSites : defaultSites()
}

function sitesFor({ title, subtitle, author }) {
  const words = encodeURIComponent([title, subtitle, author].filter(Boolean).join(' '))
  return chosenSites()
    .map((id) => SITES.find((site) => site.id === id))
    .filter(Boolean)
    .map(({ id, name, url }) => ({ id, name, letter: name.charAt(0).toUpperCase(), logo: logoOf(id), url: url + words }))
}

export default {
  wanted: (of) => !!of.title && chosenSites().length > 0,
  facts: { sites: (me) => sitesFor(me.of) },
  act: (me) => ({
    open(id) {
      const site = sitesFor(me.of).find((one) => one.id === id)
      if (site) window.open(site.url, '_blank', 'noopener,noreferrer')
    }
  })
}
