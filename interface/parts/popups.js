const open = 'yes/no'
const close = { label: 'Close', what: 'Closes it. The back button does the same' }
// Every pop-up has these two, and a closed state in which it shows nothing
export const popup = ({ label, what, facts, act, states }) => {
  const [first] = Object.values(states)
  return { label, what, layer: true, facts: { open, ...facts }, act: { ...act, close }, states: { ...Object.fromEntries(Object.entries(states).map(([name, more]) => [name, { open: true, ...more }])), closed: { ...first, open: false } } }
}

const kinds = [
  ['all', 'All'],
  ['genres', 'Genre'],
  ['series', 'Series'],
  ['progress', 'Progress'],
  ['issues', 'Issues']
].map(([id, name]) => ({ id, name, more: !['all', 'issues'].includes(id), chosen: id === 'all' }))
const genres = ['Fantasy', 'Military', 'Mystery'].map((name) => ({ id: name.toLowerCase(), name, chosen: false }))
const ways = [
  ['media.metadata.title', 'Title'],
  ['addedAt', 'Added at'],
  ['media.duration', 'Duration']
].map(([id, name], i) => ({ id, name, chosen: !i }))
const headers = [{ id: 'CF-Access-Client-Id', name: 'CF-Access-Client-Id', value: '••••••••••••', shown: false }, { id: 'X-Api-Key', name: 'X-Api-Key', value: 'an-example', shown: true }]
const typed = { adding: false, name: '', value: '', error: '' }
const playlists = [{ id: 'p1', name: 'Road trip', covers: ['/book_placeholder.jpg'], entries: 3, has: true }, { id: 'p2', name: 'For the garden', covers: [], entries: 0, has: false }]
const lists = { loading: false, busy: false, picked: 1, naming: false, draft: '' }
const feed = { name: 'Halcyon', live: false, address: 'https://books.example.org/feed/halcyon', slug: 'halcyon', unlisted: true, owner: '', email: '', admin: true, insecure: false, undated: false, copied: false, busy: false }
const fresh = [['The Third One', '3', false], ['The Second One', '2', false], ['Pilot', '1', true]].map(([title, number, there], id) => ({ id, title, text: id ? '' : 'A voice in the storm.', number, published: 1766500000000 - id * 604800000, there, chosen: false }))
const authors = ['A. Nonymous', 'Marcus Vane jr.', 'Various'].map((name, id) => ({ id: `a${id}`, name }))
const tidy = { loading: false, authors, removing: false, gone: null }

export default {
  popup: {
    ...popup({
      label: 'Pop-up',
      what: 'The frame around every pop-up that is not a part of its own. What is in it goes where the piece says <slot />, and what the app puts beside it where it says <slot name="outer" />.',
      facts: { busy: 'yes/no · something is being saved', full: 'yes/no · it needs the whole screen' },
      act: {},
      states: { open: { busy: false, full: false }, 'a big one': { busy: false, full: true }, saving: { busy: true, full: false } }
    }),
    frame: true
  },
  choose: popup({
    label: 'Pick one',
    what: 'A list to pick from. The app uses it for its small menus and for many settings.',
    facts: { title: 'text · can be empty', about: 'text · the name of the book or the episode the menu belongs to. Empty when it is about nothing of the kind', options: [{ id: 'id', name: 'text', icon: 'text · name of a Material symbol, or empty', chosen: 'yes/no' }] },
    act: { pick: { label: 'Pick', what: 'Takes this one', of: 'options' } },
    states: {
      'a menu': { title: '', about: 'Halcyon', options: [{ id: 'history', name: 'History', icon: 'history', chosen: false }, { id: 'more_info', name: 'More info', icon: 'info', chosen: false }] },
      'a setting': { title: 'Theme', about: '', options: [{ id: 'dark', name: 'Dark', icon: '', chosen: true }, { id: 'light', name: 'Light', icon: '', chosen: false }] }
    }
  }),
  filter: popup({
    label: 'Filter',
    what: 'Which books of the library you want to see. First the kind, such as genre or author, then one of the choices.',
    facts: {
      kinds: [{ id: 'id', name: 'text', more: 'yes/no · it has choices of its own', chosen: 'yes/no' }],
      kind: 'text? · the kind you are looking into',
      choices: [{ id: 'id', name: 'text', chosen: 'yes/no' }],
      filtered: 'yes/no · a filter is on'
    },
    act: {
      pickKind: { label: 'Pick', what: 'Looks into this kind. One without choices is used right away', of: 'kinds' },
      pick: { label: 'Pick', what: 'Uses this one', of: 'choices' },
      allKinds: { label: 'Back to all kinds', what: 'Leaves this kind', when: (facts) => !!facts.kind },
      clear: { label: 'Show all', what: 'Takes the filter away', when: (facts) => facts.filtered }
    },
    states: {
      'nothing picked': { kinds, kind: null, choices: [], filtered: false },
      genres: { kinds, kind: 'genres', choices: genres, filtered: false },
      'nothing to pick': { kinds, kind: 'genres', choices: [], filtered: false },
      filtered: { kinds: kinds.map((kind) => ({ ...kind, chosen: kind.id === 'genres' })), kind: 'genres', choices: genres.map((genre, i) => ({ ...genre, chosen: !i })), filtered: true }
    }
  }),
  sort: popup({
    label: 'Sort',
    what: 'What the books, or the episodes of a podcast, are sorted by.',
    facts: { ways: [{ id: 'id', name: 'text', chosen: 'yes/no' }], descending: 'yes/no · from the end to the start' },
    act: { pick: { label: 'Pick', what: 'Sorts by this. Picking the same again turns the order around', of: 'ways' } },
    states: { 'by title': { ways, descending: false }, 'newest first': { ways: ways.map((way) => ({ ...way, chosen: way.id === 'addedAt' })), descending: true } }
  }),
  question: popup({
    label: 'Question',
    what: 'Asks for a yes or a no, tells you something, or lets you type something. It can come while another pop-up is open, so it lies above them. Without a piece for it, the phone asks with its own box.',
    facts: {
      kind: 'text · confirm (yes or no), alert (something to read, only yes) or prompt (something to type)',
      title: 'text',
      text: 'text',
      yes: 'text · for the button',
      no: 'text · for the other button',
      typed: 'text · for prompt',
      hint: 'text · for prompt: what could go there'
    },
    act: {
      type: { label: 'Type', what: 'Changes the text', needs: { text: 'text' }, when: (facts) => facts.kind === 'prompt' },
      yes: { label: 'Yes', what: 'Goes ahead' },
      no: { label: 'No', what: 'Leaves everything as it is', when: (facts) => facts.kind !== 'alert' }
    },
    states: {
      confirm: { kind: 'confirm', title: 'Confirm', text: 'Mark this book as finished?', yes: 'OK', no: 'Cancel', typed: '', hint: '' },
      alert: { kind: 'alert', title: 'Progress sync failed', text: 'Your progress does not reach the server right now.', yes: 'OK', no: 'Cancel', typed: '', hint: '' },
      prompt: { kind: 'prompt', title: 'Name', text: 'What should it be called?', yes: 'OK', no: 'Cancel', typed: '', hint: 'My folder' }
    }
  }),
  messages: {
    label: 'Messages',
    what: 'Short messages that come and go by themselves. Without a piece for them, the app shows them at the bottom.',
    facts: { messages: [{ id: 'id', kind: 'text · info, success, error or warning', text: 'text', button: 'text · for the button. Usually there is none' }] },
    act: {
      dismiss: { label: 'Dismiss', what: 'Takes it away', of: 'messages' },
      press: { label: 'Do it', what: 'What the button says', of: 'messages', when: (message) => !!message.button }
    },
    states: {
      none: { messages: [] },
      two: { messages: [{ id: 1, kind: 'success', text: 'Bookmark added', button: '' }, { id: 2, kind: 'error', text: 'Failed to update', button: '' }] },
      'with a button': { messages: [{ id: 3, kind: 'info', text: 'This needs a NanoHive server', button: 'Settings' }] }
    }
  },
  headers: popup({
    label: 'Headers of your own',
    what: 'Names and values that go along with every request to the server, such as a service token for Cloudflare. For the server you are adding.',
    facts: {
      headers: [{ id: 'id', name: 'text', value: 'text · only dots until you ask for it, because it can be a secret', shown: 'yes/no' }],
      adding: 'yes/no · you are typing a new one',
      name: 'text · of the new one',
      value: 'text · of the new one',
      error: 'text · what is wrong with it'
    },
    act: {
      reveal: { label: 'Show or hide', what: 'Its value', of: 'headers', when: (header, facts) => !facts.adding },
      remove: { label: 'Remove', what: 'Takes it away', of: 'headers', when: (header, facts) => !facts.adding },
      add: { label: 'New header', what: 'Lets you type one', when: (facts) => !facts.adding },
      typeName: { label: 'Name', what: 'Changes it', needs: { text: 'text' }, when: (facts) => facts.adding },
      typeValue: { label: 'Value', what: 'Changes it', needs: { text: 'text' }, when: (facts) => facts.adding },
      save: { label: 'Save', what: 'Puts it on the list. One with the same name is replaced', when: (facts) => facts.adding },
      stop: { label: 'Don’t save', what: 'Back to the list', when: (facts) => facts.adding }
    },
    states: {
      two: { ...typed, headers },
      none: { ...typed, headers: [] },
      'a new one': { ...typed, headers, adding: true, name: 'X-Api-Key' },
      'not allowed': { ...typed, headers, adding: true, name: 'X Api Key', error: 'The name can only contain letters, numbers and - _ . ! # $ % & * + ^ | ~' }
    }
  }),
  details: popup({
    label: 'Details',
    what: 'What the server knows about this book besides what its page says.',
    facts: { title: 'text', size: 'number · in bytes, 0 when it is not known', id: 'text · the server’s own name for it, for when you ask somebody for help' },
    act: {},
    states: { some: { title: 'Halcyon', size: 612000000, id: 'b7c1a5de-0f2b-4b5e-9a0d-3f7f5f0c9a11' }, 'hardly anything': { title: 'Halcyon', size: 0, id: 'b7c1a5de-0f2b-4b5e-9a0d-3f7f5f0c9a11' } }
  }),
  'big-cover': popup({
    label: 'The big cover',
    what: 'The cover of a book on the whole screen.',
    facts: { cover: 'picture · as big as the server has it', title: 'text' },
    act: {},
    states: { some: { cover: '/book_placeholder.jpg', title: 'Halcyon' } }
  }),
  'add-to-playlist': popup({
    label: 'Add to a playlist',
    what: 'Which of your playlists the books or episodes you have picked are in, and new ones for them.',
    facts: {
      loading: 'yes/no',
      busy: 'yes/no · something is being saved',
      picked: 'number · of books or episodes it is about',
      playlists: [{ id: 'id', name: 'text', covers: 'pictures · of its first entries, up to ten', entries: 'number', has: 'yes/no · they are all in it already' }],
      naming: 'yes/no · you are giving a new one its name',
      draft: 'text · what you typed'
    },
    act: {
      toggle: { label: 'Put in or take out', what: 'Of this playlist', of: 'playlists', when: (list, facts) => !facts.naming },
      open: { label: 'Open', what: 'Opens its page', of: 'playlists', when: (list, facts) => !facts.naming },
      create: { label: 'New playlist', what: 'Asks for a name', when: (facts) => !facts.naming },
      type: { label: 'Name', what: 'Changes it', needs: { text: 'text' }, when: (facts) => facts.naming },
      save: { label: 'Save', what: 'Makes the playlist, with them in it', when: (facts) => facts.naming && !facts.busy },
      stop: { label: 'Don’t save', what: 'Back to the list', when: (facts) => facts.naming }
    },
    states: {
      two: { ...lists, playlists },
      none: { ...lists, playlists: [] },
      loading: { ...lists, playlists: [], loading: true },
      'a new one': { ...lists, playlists, naming: true, draft: 'Road trip' },
      saving: { ...lists, playlists, naming: true, draft: 'Road trip', busy: true }
    }
  }),
  'rss-feed': popup({
    label: 'RSS feed',
    what: 'Opens a book, a series or a podcast as a feed other podcast apps can play, or closes it again.',
    facts: {
      name: 'text · what it is about',
      live: 'yes/no · it is open',
      address: 'text · of the feed. Before it is open: what it will be',
      slug: 'text · the last part of the address, which you can choose',
      unlisted: 'yes/no · podcast directories are asked not to list it',
      owner: 'text · a name for the directories. Can be empty',
      email: 'text · an address for them. Can be empty',
      admin: 'yes/no · only admins can open and close feeds',
      insecure: 'yes/no · the server has no https, which most podcast apps want',
      undated: 'yes/no · some episodes have no date, which some apps want',
      copied: 'yes/no · the address has been copied',
      busy: 'yes/no'
    },
    act: {
      typeSlug: { label: 'End of the address', what: 'Changes it', needs: { text: 'text' }, when: (facts) => !facts.live },
      toggleUnlisted: { label: 'Not in directories', what: 'Or in them', when: (facts) => !facts.live },
      typeOwner: { label: 'Owner', what: 'Changes the name', needs: { text: 'text' }, when: (facts) => !facts.live },
      typeEmail: { label: 'E-mail', what: 'Changes the address', needs: { text: 'text' }, when: (facts) => !facts.live },
      openFeed: { label: 'Open the feed', what: 'From then on anyone with the address can listen', when: (facts) => !facts.live && facts.admin },
      copy: { label: 'Copy the address', what: 'To put it into another app', when: (facts) => facts.live },
      closeFeed: { label: 'Close the feed', what: 'The address stops working', when: (facts) => facts.live && facts.admin && !facts.busy }
    },
    states: {
      'not open': feed,
      open: { ...feed, live: true, copied: true },
      'open, for anybody else': { ...feed, live: true, admin: false, owner: 'mara' },
      'with warnings': { ...feed, insecure: true, undated: true, address: 'http://192.168.1.20:13378/feed/halcyon' },
      closing: { ...feed, live: true, busy: true }
    }
  }),
  'new-episodes': popup({
    label: 'New episodes',
    what: 'What the podcast’s feed has, for the server to download.',
    facts: {
      entries: [{ id: 'id', title: 'text', text: 'text · can be empty', number: 'text', published: 'time?', there: 'yes/no · the server has it already', chosen: 'yes/no' }],
      chosen: 'number'
    },
    act: {
      toggle: { label: 'This one or not', what: 'Picks it, or no longer', of: 'entries', when: (episode) => !episode.there },
      add: { label: 'Get them', what: 'The server downloads those you picked', when: (facts) => facts.chosen > 0 }
    },
    states: { some: { entries: fresh, chosen: 0 }, 'one picked': { entries: fresh.map((one, i) => ({ ...one, chosen: i === 1 })), chosen: 1 }, many: { entries: Array.from({ length: 300 }, (_, i) => ({ ...fresh[i % 3], id: i, title: `Episode ${300 - i}`, number: String(300 - i) })), chosen: 0 } }
  }),
  'pick-folder': popup({
    label: 'Where to put it?',
    what: 'Comes before a download when there is more than one folder for it.',
    facts: { kind: 'text · book or podcast', folders: [{ id: 'id', name: 'text', ownStorage: 'yes/no · the room only this app can get to' }] },
    act: { pick: { label: 'Here', what: 'Downloads it into this folder', of: 'folders' } },
    states: { two: { kind: 'book', folders: [{ id: 'f1', name: 'Audiobooks', ownStorage: false }, { id: 'internal-book', name: 'Internal App Storage', ownStorage: true }] } }
  }),
  'tidy-authors': popup({
    label: 'Tidy authors',
    what: 'Authors who are left without a book, to remove them all. Only for admins.',
    facts: {
      loading: 'yes/no',
      authors: [{ id: 'id', name: 'text' }],
      removing: 'yes/no',
      gone: 'number? · how many were removed. Whoever is still on the list then could not be. Nothing before'
    },
    act: { removeAll: { label: 'Remove all of them', what: 'From the server, for everybody', when: (facts) => !facts.loading && !facts.removing && facts.authors.length > 0 } },
    states: { some: tidy, none: { ...tidy, authors: [] }, removing: { ...tidy, removing: true }, 'all gone': { ...tidy, authors: [], gone: 3 }, 'some could not be removed': { ...tidy, authors: authors.slice(2), gone: 2 }, loading: { ...tidy, authors: [], loading: true } }
  }),
  libraries: popup({
    label: 'Libraries',
    what: 'All libraries of the server, to change between them.',
    facts: { libraries: [{ id: 'id', name: 'text', icon: 'text · for <ui-library-icon icon="…" />', podcasts: 'yes/no', chosen: 'yes/no' }] },
    act: { pick: { label: 'Open', what: 'Changes to this library', of: 'libraries' } },
    states: {
      two: {
        libraries: [
          { id: 'a', name: 'Audiobooks', icon: 'audiobookshelf', podcasts: false, chosen: true },
          { id: 'b', name: 'Podcasts', icon: 'podcast', podcasts: true, chosen: false }
        ]
      }
    }
  })
}
