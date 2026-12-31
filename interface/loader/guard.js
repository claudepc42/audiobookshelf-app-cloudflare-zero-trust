/* If the app hangs or crashes while it starts with a theme, it can't fix itself. So every start with a theme is counted and
   the count is cleared once the app is up. After two starts in a row that never got that far, NanoHive takes over. */
const KEY = 'interface-start'

export const guard = {
  mayStart(id) {
    const [last, failed] = (localStorage.getItem(KEY) || '').split('|')
    if (last === id && Number(failed) >= 2) return false
    localStorage.setItem(KEY, `${id}|${last === id ? Number(failed) + 1 : 1}`)
    // Being able to notice that you leave the app also means it isn't stuck
    document.addEventListener('visibilitychange', guard.started, { once: true })
    return true
  },
  started: () => localStorage.removeItem(KEY)
}
