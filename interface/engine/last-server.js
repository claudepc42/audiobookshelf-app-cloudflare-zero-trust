import { app } from './app'

/* Which server you were on last. The app forgets that as soon as you sign out, and then the list of your servers could not say which
   one it was. It is only known until the app is closed. */
let last = null
export const lastServer = () => last

export const watchLastServer = () =>
  app.store.watch(
    ({ user }) => user.serverConnectionConfig,
    (config) => {
      if (config?.id) last = config.id
    },
    { immediate: true }
  )
