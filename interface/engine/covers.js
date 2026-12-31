import { Capacitor } from '@capacitor/core'
import { app } from './app'

// The address of a book's cover: its file on this phone for a downloaded one, otherwise the server's. Empty when it has none
export function coverOf(item) {
  if (item?.isLocal) return item.coverContentUrl ? Capacitor.convertFileSrc(item.coverContentUrl) : ''
  return app.store.getters['globals/getLibraryItemCoverSrc'](item) || ''
}
