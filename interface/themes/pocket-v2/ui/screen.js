import { pad } from './pad'

/* The part of the display that scrolls, for the up and down of the cross: the window on top, or else the screen. .p2-scroll is a part
   of a screen that scrolls by itself */
const seen = (all) => [...document.querySelectorAll(all)].filter((e) => e.getClientRects().length && e.scrollHeight > e.clientHeight + 4)
const scroller = () => seen('.p2-over .p2-win-body').pop() || seen('.p2-scroll').pop() || document.getElementById('bookshelf-wrapper') || seen('#content .theme-screen, #content .overflow-y-auto')[0]

export function turnPage(way) {
  // In a book, a page is a page. Unless there is a window over it
  if (pad.turn && !document.querySelector('.p2-over')) return pad.turn(way)
  const page = scroller()
  page?.scrollBy({ top: way * page.clientHeight * 0.8, behavior: 'smooth' })
}
