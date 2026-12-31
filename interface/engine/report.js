import Vue from 'vue'
import { app } from './app'

/* Telling the server's admin that something is wrong with a book. NH source: nhReportLink() and the form in book-details.js:737-913.
   Two parts: `report` is the way to it, on a book's page or wherever a theme wants it, and `report-form` the form itself.

   `of` is { book, title }: the server's id of the book, and its title for the admin's list. */
const REASONS = ['missing', 'quality', 'play', 'wrong', 'chapters', 'other']
const form = Vue.observable({ about: null, reason: REASONS[0], note: '', status: '' })
const start = (about) => Object.assign(form, { about, reason: REASONS[0], note: '', status: '' })

async function send() {
  const { about } = form
  form.status = 'sending'
  try {
    await app.server.post('/_nh/api/reports', { itemId: about.book, title: about.title, reason: form.reason, note: form.note })
    if (form.about !== about) return
    form.status = 'sent'
    // Long enough to read that it worked
    setTimeout(() => form.about === about && start(null), 1100)
  } catch (error) {
    if (form.about === about) form.status = 'failed'
    if (error?.status === 404) app.needsServer()
  }
}

export const report = {
  wanted: (of) => !!of.book && app.store.getters.nhServerFeaturesOn,
  facts: {},
  act: (me) => ({ open: () => start({ book: me.of.book, title: me.of.title || '' }) })
}

export const reportForm = {
  watch: {
    // It is about a book on the screen you were on
    '$route.fullPath': () => start(null)
  },

  facts: {
    open: () => !!form.about,
    title: () => form.about?.title || '',
    reasons: () => REASONS,
    reason: () => form.reason,
    note: () => form.note,
    status: () => form.status
  },
  act: () => ({
    pick: (reason) => (form.reason = reason),
    type: (note) => (form.note = note),
    send: () => form.status === 'sending' || form.status === 'sent' || send(),
    close: () => start(null)
  })
}
