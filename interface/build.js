const fs = require('fs')
const path = require('path')

// Cards are imported by their path, without .vue. With it, a borrowed card gets the official one it builds on
const cards = fs.readdirSync(path.resolve(__dirname, 'borrowed/cards')).map((file) => [`@/components/cards/${path.basename(file, '.vue')}$`, path.resolve(__dirname, 'borrowed/cards', file)])

/* While the app is still loading, its page is gray. A theme with another color would blink then, so the page starts in the color it had
   last time (loader/edges.js puts it there). --color-bg is what the app's own styles take for it */
const FIRST = 'interface-first-color'
const firstColor = `try{var c=localStorage.getItem('${FIRST}'),h=document.documentElement;if(/^#[0-9a-f]{6}$/i.test(c)){h.style.background=c;h.style.setProperty('--color-bg',[1,3,5].map(function(i){return parseInt(c.substr(i,2),16)}).join(' '))}}catch(e){}`

// What nuxt.config.js needs from here. A borrowed part takes the place of the official one with the same name
module.exports = {
  head: { script: { hid: FIRST, innerHTML: firstColor }, raw: { [FIRST]: ['innerHTML'] } },
  // Of two components with the same name, the lowest level is used
  components: [
    { path: '~/components', level: 1 },
    { path: '~/interface/borrowed', level: 0, ignore: ['pages/**', 'shared/**'] }
  ],
  extend(config) {
    // Questions go through the engine, which knows whether the phone or a theme asks them
    config.resolve.alias = { ...Object.fromEntries(cards), '@capacitor/dialog$': path.resolve(__dirname, 'engine/question.js'), ...config.resolve.alias }
  },
  extendRoutes(routes) {
    routes.forEach((route) => {
      const borrowed = path.resolve(__dirname, 'borrowed', `${route.chunkName}.vue`)
      if (fs.existsSync(borrowed)) route.component = borrowed
      if (route.children) module.exports.extendRoutes(route.children)
    })
  }
}
