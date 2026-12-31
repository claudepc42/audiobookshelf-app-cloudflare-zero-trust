import { app } from './app'

// "Friday, good morning, locke". Not for podcasts, as always
export default {
  wanted: () => app.store.getters['libraries/getCurrentLibraryMediaType'] !== 'podcast',

  // The time of day is taken once, when Home opens
  data: () => ({ now: Date.now() }),

  facts: {
    name: () => app.store.state.user.user?.username || '',
    now: (me) => me.now,
    partOfDay(me) {
      const hour = new Date(me.now).getHours()
      return hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
    }
  },
  act: () => ({})
}
