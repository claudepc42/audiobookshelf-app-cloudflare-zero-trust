import Vue from 'vue'
import { app } from './app'

/* What people have reported about books, for the admin. NH source: nhReportsAdminRender, enhancements.js:6875-6927. Two parts:
   `reports` is the way to it, and `reports-list` the list itself. */
const list = Vue.observable({ open: false, loading: false, reports: [], busy: null })

async function open() {
  list.open = true
  list.loading = true
  // Without an answer it is just empty
  const answer = await app.server.get('/_nh/api/reports-admin').catch(() => null)
  list.reports = answer?.reports || []
  list.loading = false
}
async function resolve(id) {
  list.busy = id
  try {
    await app.server.delete(`/_nh/api/reports-admin?id=${encodeURIComponent(id)}`)
    list.reports = list.reports.filter((report) => report.id !== id)
  } catch (error) {
    app.say('error', 'Failed to resolve report')
  }
  list.busy = null
}
const close = () => (list.open = false)

export const reports = {
  wanted: () => app.store.getters['user/getIsAdminOrUp'] && app.store.getters.nhServerFeaturesOn,
  facts: {},
  act: () => ({ open })
}

export const reportsList = {
  facts: {
    open: () => list.open,
    loading: () => list.loading,
    reports: () => list.reports.map(({ id, itemId, title, reason, user, ts, note }) => ({ id, book: title || itemId, path: `/item/${itemId}`, reason: reason || 'other', by: user || '', when: ts || null, note: note || '', busy: list.busy === id }))
  },
  act: () => ({
    openBook(id) {
      const report = list.reports.find((one) => one.id === id)
      close()
      app.router.push(`/item/${report.itemId}`)
    },
    resolve,
    close
  })
}
