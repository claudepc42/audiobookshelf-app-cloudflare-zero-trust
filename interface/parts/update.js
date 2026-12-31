export default {
  label: 'New version',
  what: 'Says that there is a newer version of the app. Goes away by itself after half a minute.',
  facts: { version: 'text' },
  act: {
    show: { label: 'What’s new', what: 'Opens the page of the new version' },
    later: { label: 'Later', what: 'Puts it away for now' },
    skip: { label: 'Not this one', what: 'Says nothing until there is another one' }
  },
  states: { always: { version: 'v13.6' } }
}
