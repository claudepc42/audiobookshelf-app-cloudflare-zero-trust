const tab = (id, name, here = false) => ({ id, name, path: id === 'home' ? '/bookshelf' : `/bookshelf/${id}`, here })
const books = [tab('home', 'Home', true), tab('library', 'Library'), tab('series', 'Series'), tab('collections', 'Collections'), tab('authors', 'Authors'), tab('narrators', 'Narrators'), tab('playlists', 'Playlists')]

export default {
  label: 'Tabs',
  what: 'The way to the main screens of a library. Tabs you have hidden are left out already.',
  facts: {
    tabs: [
      {
        id: 'id · home, library, series, collections, authors, narrators, playlists, latest or add-podcast',
        name: 'text · in the language of the app',
        path: 'text · where it leads, for a link',
        here: 'yes/no · you are on this screen'
      }
    ],
    podcasts: 'yes/no · this library holds podcasts'
  },
  act: {
    go: { label: 'Go', what: 'Opens that screen', of: 'tabs' }
  },
  states: {
    books: { tabs: books, podcasts: false },
    'some hidden': { tabs: books.filter((t) => !['collections', 'narrators', 'playlists'].includes(t.id)), podcasts: false },
    podcasts: { tabs: [tab('home', 'Home', true), tab('latest', 'Latest'), tab('library', 'Library'), tab('add-podcast', 'Add')], podcasts: true },
    'none of them open': { tabs: books.map((t) => ({ ...t, here: false })), podcasts: false }
  }
}
