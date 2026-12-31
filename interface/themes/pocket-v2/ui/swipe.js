/* A quick pull up or down, counted the way the app itself does it: more than 100 points in at most 1.2 seconds, and more up or down
   than sideways. Where a finger has less way than that, such as the small display at the upper edge of a phone on its side, most of
   the way is enough. from and to: { x, y, when }. Gives back 'up', 'down', or nothing */
const FAR = 100
const QUICK = 1200

export function swipe(from, to) {
  const went = to.y - from.y
  if (to.when - from.when > QUICK || Math.abs(went) <= Math.abs(to.x - from.x)) return ''
  if (went > FAR) return 'down'
  return went < -Math.min(FAR, from.y * 0.6) ? 'up' : ''
}
