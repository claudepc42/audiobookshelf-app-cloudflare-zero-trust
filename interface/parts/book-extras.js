import { popup } from './popups.js'

// What NanoHive adds to the page of a book. Each works anywhere: say which book with :of. On the page itself that is known already
const site = (id, name, logo = `/booksites/${id}.png`) => ({ id, name, letter: name[0], logo, url: `https://example.org/${id}` })
const none = { average: 0, count: 0, reviews: 0, step: 0.5, canRate: true, mine: null, writing: false, draft: '', status: '', everyone: [] }
const everyone = [
  { id: 'u1', name: 'mara', you: true, photo: '', stars: 4.5, review: 'Slow start, wonderful end.', when: 1766500000000, hidden: false, canRemove: false },
  { id: 'u2', name: 'jonas', you: false, photo: '/book_placeholder.jpg', stars: 5, review: '', when: 1766400000000, hidden: false, canRemove: true },
  { id: 'u3', name: '', you: false, photo: '', stars: 3, review: 'Not for me.', when: null, hidden: true, canRemove: true }
]
const rated = { ...none, average: 4.17, count: 3, reviews: 2, mine: { stars: 4.5, review: 'Slow start, wonderful end.' }, everyone }
const dates = { started: 1764500000000, finished: 1766500000000, canChangeStarted: true, savingStarted: false, savingFinished: false }
const reasons = ['missing', 'quality', 'play', 'wrong', 'chapters', 'other']

export default {
  lookup: {
    label: 'Find it elsewhere',
    what: 'Sites to look this book up at, those you picked or the usual ones for your language. :of="{ title, subtitle, author }"',
    fallback: 'nanohive',
    facts: { sites: [{ id: 'id', name: 'text', letter: 'text · the first of its name, for when there is no logo', logo: 'picture · one color, see-through. Can be empty', url: 'text · where it leads, for a link' }] },
    act: { open: { label: 'Open', what: 'Opens the site with this book searched for', of: 'sites' } },
    states: { two: { sites: [site('goodreads', 'Goodreads'), site('amazon_com', 'Amazon.com')] }, 'no logo': { sites: [site('mine', 'My own', '')] } }
  },
  ratings: {
    label: 'Ratings and reviews',
    what: 'The stars everyone on the server gave, their reviews, and yours. :of="{ book, library }"',
    fallback: 'nanohive',
    facts: {
      average: 'number · 0 to 5',
      count: 'number · of ratings',
      reviews: 'number · of those with a review',
      step: 'number · how fine the stars are: 1, 0.5 or 0.25',
      canRate: 'yes/no · you are signed in',
      mine: { stars: 'number', review: 'text' },
      writing: 'yes/no · you are writing a review',
      draft: 'text · what you have typed so far. It stays until you save it',
      status: 'text · saving, failed, or empty',
      everyone: [{ id: 'id', name: 'text · empty for someone who hides it', you: 'yes/no', photo: 'picture', stars: 'number', review: 'text', when: 'time?', hidden: 'yes/no · hidden from everyone but the admin', canRemove: 'yes/no' }]
    },
    act: {
      rate: { label: 'Rate', what: 'Gives this many stars', needs: { stars: 'number' }, when: (facts) => facts.canRate },
      write: { label: 'Write a review', what: 'Starts writing, or stops it', when: (facts) => facts.canRate && !!facts.mine },
      type: { label: 'Type', what: 'Changes the text', needs: { text: 'text' }, when: (facts) => facts.writing },
      saveReview: { label: 'Save the review', what: 'Saves it with your stars', when: (facts) => facts.writing },
      remove: { label: 'Remove', what: 'Takes your rating and your review away', when: (facts) => !!facts.mine },
      removeFrom: { label: 'Remove', what: 'Takes someone else’s away, as the admin', of: 'everyone', when: (rating) => rating.canRemove }
    },
    states: {
      'nobody yet': none,
      'by you and others': rated,
      writing: { ...rated, writing: true, draft: 'Slow start, wonderful end. And the' },
      saving: { ...rated, status: 'saving' },
      failed: { ...rated, status: 'failed' },
      'signed out': { ...rated, canRate: false, mine: null }
    }
  },
  dates: {
    label: 'Started and finished',
    what: 'The dates you started and finished this book, and changing them. :of="{ book, local }"',
    fallback: 'nanohive',
    facts: {
      started: 'time?',
      finished: 'time?',
      canChangeStarted: 'yes/no · only a NanoHive server can keep another one',
      savingStarted: 'yes/no',
      savingFinished: 'yes/no'
    },
    act: {
      changeStarted: { label: 'Started on', what: 'Changes it', needs: { day: 'time' }, when: (facts) => !!facts.started && facts.canChangeStarted },
      changeFinished: { label: 'Finished on', what: 'Changes it', needs: { day: 'time' }, when: (facts) => !!facts.finished }
    },
    states: { finished: dates, 'in progress': { ...dates, finished: null }, 'without NanoHive’s server': { ...dates, canChangeStarted: false }, saving: { ...dates, savingFinished: true } }
  },
  report: {
    label: 'Report a problem',
    what: 'The way to the form that tells the server’s admin what is wrong with this book. :of="{ book, title }"',
    fallback: 'nanohive',
    facts: {},
    act: { open: { label: 'Report a problem', what: 'Opens the form' } },
    states: { always: {} }
  },
  'report-form': {
    ...popup({
      label: 'Report a problem: the form',
      what: 'Opens with the button above. What the reasons are called is up to the theme.',
      facts: {
        title: 'text · of the book',
        reasons: 'texts · missing (something is missing), quality (sounds bad), play (won’t play), wrong (wrong book or cover), chapters, other',
        reason: 'text · the one you picked',
        note: 'text · what you typed',
        status: 'text · sending, sent, failed, or empty'
      },
      act: {
        pick: { label: 'This is it', what: 'Picks the reason', needs: { reason: 'one of missing, quality, play, wrong, chapters or other' } },
        type: { label: 'Note', what: 'Changes the note', needs: { note: 'text' } },
        send: { label: 'Send', what: 'Sends the report. After a moment the form closes', when: (facts) => !['sending', 'sent'].includes(facts.status) }
      },
      states: {
        empty: { title: 'Halcyon', reasons, reason: 'missing', note: '', status: '' },
        filled: { title: 'Halcyon', reasons, reason: 'chapters', note: 'Chapter 12 starts in the middle of 11', status: '' },
        sending: { title: 'Halcyon', reasons, reason: 'chapters', note: '', status: 'sending' },
        sent: { title: 'Halcyon', reasons, reason: 'chapters', note: '', status: 'sent' },
        failed: { title: 'Halcyon', reasons, reason: 'chapters', note: 'Chapter 12', status: 'failed' }
      }
    }),
    fallback: 'nanohive'
  }
}
