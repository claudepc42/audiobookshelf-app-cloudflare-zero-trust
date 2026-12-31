import { Directory, Filesystem } from '@capacitor/filesystem'
import { app } from './app'
import { needExtras, photoOf } from './series-extras'

/* Your own photo, for the ranking and the reviews. NH source: nhAvatarSave/nhAvatarPut, enhancements.js:8161-8194.

   NanoHive's server only takes photos from an admin, even your own, and that server isn't ours to change. So an admin's goes
   to the server, where everybody sees it. Anybody else's stays on this phone and is only seen here. */
const BIGGEST = 2 * 1024 * 1024
const forEveryone = () => app.store.getters['user/getIsAdminOrUp'] && app.store.getters.nhServerFeaturesOn
const user = () => app.store.state.user.user?.id

async function keepHere(picture) {
  app.store.commit('setNhSetting', { key: 'localAvatarDataUrl', value: picture })
  await app.store.dispatch('saveNhSettings')
}
function note(photos) {
  const { nhSeriesCovers: covers, nhSeriesDescs: descs } = app.store.state
  app.store.commit('setNhSeriesMeta', { covers, descs, avatars: photos })
}
const photos = () => ({ ...app.store.state.nhAvatars })

const readFile = (file) =>
  new Promise((done, failed) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result)
    reader.onerror = failed
    reader.readAsDataURL(file)
  })

export default {
  data: () => ({ saving: false }),
  methods: {
    // The phone's own way to pick a picture
    pick() {
      const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' })
      input.onchange = () => input.files[0] && this.use(input.files[0])
      input.click()
    },
    async use(file) {
      if (file.size > BIGGEST) return app.say('error', 'Photo must be under 2MB')
      const picture = await readFile(file)
      if (forEveryone()) await this.upload(picture.split(',')[1])
      else await keepHere(picture)
    },
    /* CapacitorHttp's `data` option can only be a string or JSON — passing a base64 string straight through with
       Content-Type: application/octet-stream does NOT decode it into real bytes on the wire (confirmed: the server rejects it
       as "not a supported image"). The documented workaround is to write the base64 to a real file first (Filesystem does the
       base64->bytes decoding) and upload that file's URI with dataType: 'file', which reads the actual bytes off disk. */
    async upload(base64) {
      this.saving = true
      const path = `nh-avatar-upload-${Date.now()}.tmp`
      try {
        const written = await Filesystem.writeFile({ path, data: base64, directory: Directory.Cache })
        const answer = await app.server.post(`/_nh/api/avatar-admin?forUser=${encodeURIComponent(user())}`, written.uri, { headers: { 'Content-Type': 'application/octet-stream' }, dataType: 'file' })
        if (answer?.ext) note({ ...photos(), [user()]: answer.ext })
      } catch (error) {
        if (error?.status === 404) app.needsServer()
        else app.say('error', 'Failed to save photo')
      }
      await Filesystem.deleteFile({ path, directory: Directory.Cache }).catch(() => {})
      this.saving = false
    },
    async remove() {
      if (!forEveryone()) return keepHere(null)
      this.saving = true
      try {
        await app.server.delete(`/_nh/api/avatar-admin?forUser=${encodeURIComponent(user())}`)
        const { [user()]: gone, ...rest } = photos()
        note(rest)
      } catch (error) {
        app.say('error', 'Failed to remove photo')
      }
      this.saving = false
    }
  },
  mounted: needExtras,

  facts: {
    photo: () => (user() && photoOf(user())) || '',
    everyone: () => forEveryone(),
    saving: (me) => me.saving
  },
  act: (me) => ({ pick: () => me.pick(), remove: () => me.remove() })
}
