/* What happens to a theme's theme.css when the app is built. nuxt.config.js hands this to PostCSS.

   Its rules only count while that theme is on, or one that builds on it, and inside of a single piece of it that another
   theme has borrowed. So a theme.css is written as if there was nothing else, and a copied theme works under its new name
   right away.

     .harbor-tabs { … }   becomes   html[data-interface~='harbor'] .harbor-tabs, .t-harbor .harbor-tabs { … }
     html { … }           becomes   html[data-interface~='harbor'] { … }
     .borrowed { … }      becomes   .t-harbor { … }

   A borrowed piece should fit in with the theme that is on, so rules for html don't come along with it. What has to be
   different inside of it goes under .borrowed. */
const THEME = /[\\/]interface[\\/]themes[\\/]([\w-]+)[\\/]theme\.css$/

const scoped = (theme) => (selector) => {
  const on = `html[data-interface~='${theme}']`
  if (/^\.borrowed\b/.test(selector)) return [selector.replace('.borrowed', `.t-${theme}`)]
  return /^(html|:root)\b/.test(selector) ? [selector.replace(/^(html|:root)/, on)] : [`${on} ${selector}`, `.t-${theme} ${selector}`]
}

module.exports = () => ({
  postcssPlugin: 'interface-styles',
  Once(root) {
    const [, theme] = THEME.exec(root.source?.input.file || '') || []
    if (!theme) return
    root.walkRules((rule) => {
      if (!/keyframes$/.test(rule.parent.name)) rule.selectors = rule.selectors.flatMap(scoped(theme))
    })
  }
})
module.exports.postcss = true
