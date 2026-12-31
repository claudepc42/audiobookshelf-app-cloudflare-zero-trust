const cover = '/book_placeholder.jpg'

export default {
  label: 'Recent series',
  what: 'The series with the newest books. Only there while it is switched on, not in podcast libraries.',
  fallback: 'nanohive',
  facts: {
    series: [
      {
        id: 'id',
        name: 'text',
        count: 'number · of books',
        covers: 'pictures · up to three'
      }
    ]
  },
  act: {
    open: { label: 'Open', what: 'Opens the series', of: 'series', to: (series) => `/bookshelf/series/${series.id}` }
  },
  states: {
    some: {
      series: [
        { id: 's1', name: 'Meridian Fleet', count: 21, covers: [cover, cover, cover] },
        { id: 's2', name: 'Goblin Tax', count: 1, covers: [cover] }
      ]
    },
    none: { series: [] }
  }
}
