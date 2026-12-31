export default {
  label: 'Downloading',
  what: 'Only there while something is being downloaded.',
  facts: {
    percent: 'percent',
    filesLeft: 'number'
  },
  act: {
    open: { label: 'Show downloads', what: 'Opens the list of what is being downloaded' }
  },
  states: {
    'just started': { percent: 0, filesLeft: 12 },
    'nearly done': { percent: 93, filesLeft: 1 }
  }
}
