// The small things NanoHive adds to cards and pages. The card says what they are about, a theme only draws them
const mark = (label, what, facts, states) => ({ label, what, fallback: 'nanohive', facts, act: {}, states })

export default {
  'finished-mark': mark('Finished', 'On a book you have finished.', { place: 'text · card or page' }, { 'on a card': { place: 'card' }, 'on the book page': { place: 'page' } }),
  'rating-mark': mark(
    'Rating',
    'On a card: what everyone on the server gave it. Only there when somebody did, and while ratings are on.',
    { place: 'text · card (a book), series, or search (a hit)', average: 'number · 0 to 5', count: 'number · of ratings, for a series: of rated books' },
    { 'on a book': { place: 'card', average: 4.25, count: 3 }, 'on a series': { place: 'series', average: 3.8, count: 12 } }
  ),
  'series-finished': mark('Books finished', 'On a series: how far you are. Not there before the first finished book.', { finished: 'number · of books', total: 'number · of books' }, { some: { finished: 9, total: 21 }, all: { finished: 3, total: 3 } }),
  'series-length': mark('Number of books', 'On a series.', { total: 'number · of books' }, { many: { total: 21 }, one: { total: 1 } }),
  'series-cover': mark('Cover of a series', 'Only there when the server’s admin gave this series a cover of its own. Otherwise the covers of its books are shown.', { cover: 'picture' }, { own: { cover: '/book_placeholder.jpg' } }),
  'collection-icon': mark('Icon of a collection', 'Picked by the server’s admin, or found by the name of the collection.', { icon: 'text · name of a Material symbol', color: 'text · as #rrggbb' }, { fantasy: { icon: 'castle', color: '#7048e8' }, 'no match': { icon: 'library_books', color: '#5c5048' } })
}
