const fleet = {
  name: 'Meridian Fleet',
  loading: false,
  authors: ['Marcus Vane'],
  total: 21,
  seconds: 1322400,
  description: 'A tired crew, a stolen warship and a war nobody back home knows they are losing.\n\nCaptain Ada Rook has one rule: everyone goes home.',
  cover: '/book_placeholder.jpg',
  finished: 9,
  counted: 21,
  rating: { average: 4.2, count: 12 }
}

export default {
  label: 'About a series',
  what: 'Sits above the books of a series. Say which one with :of="{ series, library }".',
  fallback: 'nanohive',
  facts: {
    name: 'text',
    loading: 'yes/no · everything else is still empty',
    authors: 'texts · one name each',
    total: 'number · of books',
    seconds: 'seconds? · how long all of them are together. Nothing for a very long series, where not all are known',
    description: 'text · can be long and have several paragraphs. Can be empty',
    cover: 'picture · the server admin’s own for this series, or that of its first book',
    finished: 'number · of books you have finished',
    counted: 'number · of books that was counted in: the first 40 at most',
    rating: { average: 'number · 0 to 5, of the books’ own averages', count: 'number · of rated books' }
  },
  act: {},
  states: {
    full: fleet,
    loading: { ...fleet, name: '', loading: true, authors: [], total: 0, seconds: 0, description: '', cover: '', finished: 0, counted: 0, rating: null },
    'three authors, nothing finished': { ...fleet, authors: ['Marcus Vane', 'Nora Finch', 'Elowen Marsh'], finished: 0, rating: null, description: '' },
    'all finished': { ...fleet, total: 3, finished: 3, counted: 3 },
    'very long': { ...fleet, total: 118, seconds: null, counted: 40, description: fleet.description.repeat(12) }
  }
}
