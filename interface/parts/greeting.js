const evening = { name: 'locke', now: 1798161300000, partOfDay: 'evening' }

export default {
  label: 'Greeting',
  what: 'Who you are and what time of day it is. Not in podcast libraries.',
  fallback: 'nanohive',
  facts: {
    name: 'text',
    now: 'time · when Home was opened, for the day of the week',
    partOfDay: 'text · morning, afternoon or evening'
  },
  act: {},
  states: { evening, morning: { ...evening, partOfDay: 'morning' }, 'signed out': { ...evening, name: '' } }
}
