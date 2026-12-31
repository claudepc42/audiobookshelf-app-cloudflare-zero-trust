const entry = (id, name, path = '', here = false) => ({ id, name, path, here })
const all = [entry('home', 'Home', '/bookshelf', true), entry('account', 'Account', '/account'), entry('stats', 'User Stats', '/stats'), entry('local-media', 'Local Media', '/localMedia/folders'), entry('settings', 'Settings', '/settings'), entry('customize', 'Customizations', '/settings-nanohive'), entry('logs', 'Logs', '/logs'), entry('web-client', 'Go to Web Client'), entry('switch-server', 'Switch Server/User')]
const open = { open: true, name: 'locke', entries: all, customThemes: true, connection: { through: 'cloudflare', connected: true, hasLan: true, overLan: false, address: 'https://books.example.org' }, version: '0.14.3-beta', ourVersion: 'v13.2' }

export default {
  label: 'Menu',
  what: 'The way to everything that has no tab.',
  // Opens over the rest: a piece shows nothing while facts.open is no
  layer: true,
  facts: {
    open: 'yes/no',
    name: 'text · who is signed in, empty when nobody is',
    entries: [
      {
        id: 'id · connect, home, account, stats, local-media, downloads, settings, customize, logs, web-client, switch-server or refresh-login',
        name: 'text · in the language of the app',
        path: 'text · where it leads, for a link. Empty when it does something instead',
        here: 'yes/no · you are on this screen'
      }
    ],
    customThemes: 'yes/no · on for every theme but the official look',
    connection: { through: 'text · cloudflare, headers (your own) or server', connected: 'yes/no', hasLan: 'yes/no · the server has an address at home too', overLan: 'yes/no · that one is in use', address: 'text · of the server' },
    version: 'text',
    ourVersion: 'text'
  },
  act: {
    go: { label: 'Go', what: 'Opens that screen, or does what it says', of: 'entries' },
    close: { label: 'Close', what: 'Closes the menu' },
    openThemes: { label: 'Custom themes', what: 'Opens the list of all themes. Every menu has a line with this name: the words open the list, and a switch next to them does the next one' },
    toggleThemes: { label: 'Custom themes on or off', what: 'Off shows the official look, on brings back the theme you had last' },
    disconnect: { label: 'Disconnect', what: 'Signs you out', when: (facts) => !!facts.name }
  },
  states: {
    open,
    closed: { ...open, open: false },
    'signed out': { ...open, name: '', connection: null, entries: [entry('connect', 'Connect to Server', '/connect'), ...all.filter((e) => ['home', 'local-media', 'settings', 'customize', 'logs'].includes(e.id))] },
    'connection lost': { ...open, connection: { through: 'server', connected: false, hasLan: false, overLan: false, address: 'http://192.168.1.20:13378' } }
  }
}
