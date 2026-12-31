import AuthorImage from '@/components/covers/AuthorImage.vue'
import { app } from '@/interface/engine/app'

export const uses = ['imagePath', 'imgSrc', 'serverAddress']

// The address of an author's photo, worked out by the official picture component. Empty when there is none
const { serverAddress, imgSrc } = AuthorImage.computed
export function photoOfAuthor(author) {
  const me = { $store: app.store, imagePath: author.imagePath, authorId: author.id, updatedAt: author.updatedAt }
  me.serverAddress = serverAddress.call(me)
  return imgSrc.call(me) || ''
}
