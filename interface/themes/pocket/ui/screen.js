// The part of the display that scrolls, for the up and down of the cross: the window on top, or else the screen
const scroller = () => [...document.querySelectorAll('.pk-over .pk-win-body')].filter((e) => e.getClientRects().length).pop() || document.getElementById('bookshelf-wrapper') || [...document.querySelectorAll('#content .theme-screen, #content .overflow-y-auto')].find((e) => e.scrollHeight > e.clientHeight + 4)

export function turnPage(way) {
  const page = scroller()
  page?.scrollBy({ top: way * page.clientHeight * 0.8, behavior: 'smooth' })
}
