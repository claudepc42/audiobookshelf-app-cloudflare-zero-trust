/**
 * One swipe, one page, in an epub.
 *
 * When the finger lets go, epub.js (`snap.js`) slides to a fixed spot. Too often that was the wrong page:
 * - It took the page closest to where the finger let go and added one, so a long and quick swipe turned two.
 * - It only keeps the chapters nearby. When one in front was added or taken away meanwhile, everything moved but the spot
 *   didn't, and you ended up as many pages away as that chapter has.
 * - A swipe that began while the page before was still sliding got lost or counted twice.
 * - With two pages next to each other, a chapter with an odd number of pages made a swipe turn one or three.
 * - After the phone was turned, the first slide stopped half way (`resizeCanceler` waits for a slide to stop).
 *
 * So a swipe goes one page on or back from the page it began on, and moves along when the library moves everything.
 *
 * Call it whenever the book is displayed. It changes the snapper of the rendition's manager, which is there by then.
 */
export function oneSwipeOnePage(snapper) {
  if (!snapper?.scroller) return // no touch screen

  // Places are counted in pages, from the first one that is loaded. Of two next to each other it is the left one
  const { manager, element } = snapper
  const place = () => element.scrollLeft / snapper.layout.pageWidth
  const goTo = (page) => {
    element.scrollLeft = page * snapper.layout.pageWidth
  }

  // Asked before a new place is reported: does the finger still hold the page between two places?
  snapper.needsSnap = () => Math.abs(place() - Math.round(place())) * snapper.layout.pageWidth > 2

  if (snapper.oneSwipeOnePage) return
  snapper.oneSwipeOnePage = true
  let beganOn = Math.round(place())
  snapper.slide = null // { from, to } while a page is sliding

  // The two ways in which the library moves everything: a chapter in front gets its width, or is taken away.
  // While a chapter that was there before is laid out anew, it is too short for a moment. That doesn't move the place
  for (const name of ['counter', 'erase']) {
    const original = manager[name]
    manager[name] = function (...args) {
      const before = place()
      original.apply(this, args)
      const moved = Math.round(place() - before)
      beganOn += moved
      if (snapper.slide) {
        snapper.slide.from += moved
        snapper.slide.to += moved
      }
    }
  }

  // howMany: 1 is a quick swipe on, -1 one back. Without it the page closest to the finger stays
  snapper.snap = function (howMany = 0) {
    const { divisor } = this.layout
    const from = place()
    // Further away than a finger can pull? Then the book was opened somewhere else meanwhile
    if (Math.abs(from - beganOn) > divisor) beganOn = Math.round(from)
    const slide = { from, to: beganOn + (howMany || Math.round((from - beganOn) / divisor)) * divisor }

    const start = performance.now()
    const step = () => {
      if (this.slide !== slide) return
      if (this.touchCanceler || this.resizeCanceler) {
        this.slide = null
        return
      }
      const part = Math.min(1, (performance.now() - start) / this.settings.duration)
      goTo(slide.from + (slide.to - slide.from) * part)
      if (part < 1) requestAnimationFrame(step)
      else this.slide = null
    }
    this.slide = slide
    this.resizeCanceler = false
    step()
  }

  const onTouchStart = (event) => {
    if (event.touches.length > 1) return // the first finger turns the page
    if (snapper.slide) goTo(snapper.slide.to) // a page that is still sliding takes its place at once
    snapper.slide = null
    beganOn = Math.round(place())
  }
  snapper.on('touchstart', onTouchStart) // over a chapter
  snapper.scroller.addEventListener('touchstart', onTouchStart, { passive: true }) // beside one
}
