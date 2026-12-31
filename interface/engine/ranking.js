import { app } from './app'
import { fetchExtras, photoOf } from './series-extras'

/* Who on this server listens how much. An admin sees everyone: Audiobookshelf has those numbers. For everybody else the
   NanoHive server collects them from those who agreed to share theirs. NH source: nhStatsScoreboard(), enhancements.js:9438-9636. */
const PERIODS = { week: 7, month: 30, year: 365, all: Infinity }
const DAY = 86400000
const SHARED_DAYS = 400

const admin = () => app.store.getters['user/getIsAdminOrUp']
const withServer = () => app.store.getters.nhServerFeaturesOn
const sharing = () => app.store.state.nhSettings.familyStats
async function setSharing(value) {
  app.store.commit('setNhSetting', { key: 'familyStats', value })
  await app.store.dispatch('saveNhSettings')
}

function heardIn(period, stats) {
  if (!stats) return 0
  if (period === 'all') return stats.totalTime || 0
  const now = Date.now()
  return Array.from({ length: PERIODS[period] }, (_, i) => stats.days?.[new Date(now - i * DAY).toISOString().slice(0, 10)] || 0).reduce((sum, seconds) => sum + seconds, 0)
}

export default {
  data: () => ({ people: null, stats: {}, period: 'week', loading: false, joining: false }),
  computed: {
    withServer,
    ranking() {
      return (this.people || []).map(({ id, name }) => ({ id, name, seconds: heardIn(this.period, this.stats[id]) })).sort((a, b) => b.seconds - a.seconds)
    },
    total() {
      return this.ranking.reduce((sum, { seconds }) => sum + seconds, 0)
    },
    active() {
      return this.ranking.filter(({ seconds }) => seconds > 0).length
    }
  },
  watch: {
    period: 'load',
    // Only the server knows who doesn't want to be in it
    withServer: 'load'
  },
  methods: {
    async load() {
      fetchExtras()
      this.loading = true
      try {
        if (admin()) await this.loadEveryone()
        else await this.loadShared()
      } catch (error) {
        this.people = this.people || []
      }
      this.loading = false
    },
    // Without those who said they don't want to be in it
    async loadEveryone() {
      const [everyone, shared] = await Promise.all([app.server.get('/api/users').catch(() => null), withServer() ? app.server.get('/_nh/api/stats').catch(() => null) : null])
      const all = everyone?.users || everyone || []
      this.people = all.filter(({ id, isActive }) => isActive !== false && !shared?.users?.[id]?.out).map(({ id, username }) => ({ id, name: username }))
      this.loading = false
      await Promise.all(
        this.people.map(async ({ id }) => {
          const stats = await app.server.get(`/api/users/${id}/listening-stats`).catch(() => null)
          if (stats) this.$set(this.stats, id, stats)
        })
      )
    },
    async loadShared() {
      const { users = {} } = (await app.server.get('/_nh/api/stats')) || {}
      const those = Object.keys(users).filter((id) => users[id] && !users[id].out)
      this.people = those.map((id) => ({ id, name: users[id].user || '?' }))
      those.forEach((id) => this.$set(this.stats, id, { totalTime: users[id].total || 0, days: users[id].days || {} }))
    },
    // Only whole seconds per day leave the phone, for a bit more than a year. NH source: nhFsSave(), enhancements.js:9736-9761
    async share() {
      this.joining = true
      try {
        const mine = await app.server.get('/api/me/listening-stats')
        const days = Object.entries(mine?.days || {})
          .sort(([a], [b]) => (a < b ? -1 : 1))
          .slice(-SHARED_DAYS)
          .filter(([, seconds]) => seconds > 0)
        await app.server.post('/_nh/api/stats', { total: Math.round(mine?.totalTime || 0), days: Object.fromEntries(days.map(([day, seconds]) => [day, Math.round(seconds)])) })
        await setSharing(true)
        this.load()
      } catch (error) {
        if (error?.status === 404) app.needsServer()
        else app.say('error', app.text('ToastShareStatsFailed'))
      }
      this.joining = false
    },
    async stop() {
      // Should the server not answer, it is still off here
      await app.server.delete('/_nh/api/stats').catch(() => {})
      await setSharing(false)
      this.people = null
      this.load()
    }
  },
  mounted() {
    this.load()
  },

  // Who you are comes first: it decides whom you may see
  wanted: () => !!app.store.state.user.user && (withServer() || admin()),
  facts: {
    admin: () => admin(),
    sharing: () => admin() || !!sharing(),
    loading: (me) => me.loading,
    joining: (me) => me.joining,
    period: (me) => me.period,
    people: (me) => me.ranking.map(({ id, name, seconds }) => ({ id, name: name || '', photo: photoOf(id) || '', seconds })),
    total: (me) => me.total,
    active: (me) => me.active,
    average: (me) => (me.active ? me.total / me.active : 0)
  },
  act: (me) => ({
    setPeriod: (period) => (me.period = period),
    share: () => me.share(),
    stop: () => me.stop()
  })
}
