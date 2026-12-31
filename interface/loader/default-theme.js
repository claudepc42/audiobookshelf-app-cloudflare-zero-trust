import setup from '../themes/nanohive/setup'

/* The app opens with NanoHive, so its pieces come along with the app instead of being loaded when they are needed.

   Only the plugin that starts all this may import them: they use the app's own components, some of those are borrowed, and
   borrowing needs the theme loader. If that one imported the pieces, everything would wait for everything else. */
const files = require.context('@/interface/themes/nanohive/pieces', true, /\.vue$/)
export const defaultTheme = { files, setup }
