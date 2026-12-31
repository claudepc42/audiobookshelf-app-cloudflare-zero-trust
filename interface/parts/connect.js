const home = { id: 's1', name: 'https://books.example.org (mara)', address: 'https://books.example.org', user: 'mara', last: true, oldUser: false, oldSignIn: false }
const servers = [home, { ...home, id: 's2', name: 'http://192.168.1.20:13378 (jonas)', address: 'http://192.168.1.20:13378', user: 'jonas', last: false }]
const form = { step: 'servers', servers, saved: false, address: '', lanAddress: '', user: '', hasPassword: false, withPassword: true, openId: '', canCloudflare: true, headers: 0, online: true, busy: false, error: '' }
const address = { ...form, step: 'address', address: 'books.example.org' }
const person = { ...form, step: 'person', address: 'https://books.example.org', user: 'mara' }
const at = (...steps) => (facts) => steps.includes(facts.step) && !facts.busy

export default {
  'connect-page': {
    label: 'Signing in',
    what: 'Where you pick a server and sign in. It has the screen to itself: no top bar, no tabs, no player.',
    screen: true,
    holds: ['connect-form'],
    facts: { ready: 'yes/no · the saved servers are known. The form is only there then' },
    act: {
      goHome: { label: 'Home', what: 'Leaves without signing in' },
      openProject: { label: 'The project', what: 'Opens the official app’s page on GitHub' }
    },
    states: { ready: { ready: true }, 'just opened': { ready: false } }
  },
  'connect-form': {
    label: 'Signing in: the form',
    what: 'Three steps: the servers you have, the address of a new one, and who you are there. With only one server, the app tries to sign in by itself as soon as this opens.',
    facts: {
      step: 'text · servers, address or person',
      servers: [
        {
          id: 'id',
          name: 'text · its address and your name there',
          address: 'text',
          user: 'text',
          last: 'yes/no · the one you were on last',
          oldUser: 'yes/no · saved with a user id from before version 2.3. It has to be removed and added again',
          oldSignIn: 'yes/no · the server still uses the old way to sign in'
        }
      ],
      saved: 'yes/no · it is about a server you have already',
      address: 'text',
      lanAddress: 'text · its address at home, for when you are there. Can be empty',
      user: 'text',
      hasPassword: 'yes/no · there is something in the field. What it is stays with the app',
      withPassword: 'yes/no · you can sign in with a name and a password',
      openId: 'text · what the button for signing in another way says. Empty when there is none',
      canCloudflare: 'yes/no · this phone can sign in to Cloudflare',
      headers: 'number · of headers of your own',
      online: 'yes/no',
      busy: 'yes/no · the app is talking to the server',
      error: 'text · what went wrong, as the app says it'
    },
    act: {
      connect: { label: 'Sign in', what: 'Goes to this server', of: 'servers', when: (server, facts) => at('servers')(facts) },
      change: { label: 'Change', what: 'Signs in to it anew, or changes its address at home', of: 'servers', when: (server, facts) => at('servers')(facts) },
      forget: { label: 'Remove', what: 'Takes it off this phone. Asks first', of: 'servers', when: (server, facts) => at('servers')(facts) },
      explainOldUser: { label: 'About the old user id', what: 'Says what to do', of: 'servers', when: (server, facts) => at('servers')(facts) && server.oldUser },
      explainOldSignIn: { label: 'About the old way to sign in', what: 'Says what to do, with a page about it', of: 'servers', when: (server, facts) => at('servers')(facts) && server.oldSignIn },
      add: { label: 'New server', what: 'Goes on to the address', when: at('servers') },
      typeAddress: { label: 'Address', what: 'Changes the address', needs: { text: 'text' }, when: at('address') },
      typeLanAddress: { label: 'Address at home', what: 'Changes it', needs: { text: 'text' }, when: (facts) => at('address')(facts) || (at('person')(facts) && facts.saved) },
      saveLanAddress: { label: 'Save the address at home', what: 'For a server you have, without signing in', when: (facts) => at('person')(facts) && facts.saved },
      next: { label: 'Next', what: 'Looks for the server at this address', when: (facts) => at('address')(facts) && facts.online },
      customHeaders: { label: 'Headers of your own', what: 'Opens them, for a way through Cloudflare or a proxy. Drawn as headers', when: at('address') },
      cloudflare: { label: 'Cloudflare', what: 'Opens the login of Cloudflare', when: (facts) => at('address')(facts) && facts.canCloudflare },
      changeAddress: { label: 'Another address', what: 'Goes back to the address', when: (facts) => at('person')(facts) && !facts.saved },
      typeUser: { label: 'Name', what: 'Changes it', needs: { text: 'text' }, when: (facts) => at('person')(facts) && facts.withPassword },
      typePassword: { label: 'Password', what: 'Changes it', needs: { text: 'text' }, when: (facts) => at('person')(facts) && facts.withPassword },
      signIn: { label: 'Sign in', what: 'With the name and the password', when: (facts) => at('person')(facts) && facts.withPassword && facts.online },
      signInOpenId: { label: 'Sign in another way', what: 'Opens the page of whoever knows you, such as Google', when: (facts) => at('person')(facts) && !!facts.openId },
      forgetThis: { label: 'Remove this server', what: 'Takes it off this phone. Asks first', when: (facts) => at('person')(facts) && facts.saved },
      back: { label: 'All servers', what: 'Goes back to the list', when: (facts) => at('address', 'person')(facts) && facts.servers.length > 0 }
    },
    states: {
      servers: form,
      'old ones': { ...form, servers: [{ ...home, oldUser: true }, { ...servers[1], oldSignIn: true }] },
      'the first server': { ...address, servers: [], address: '' },
      'another server': { ...address, headers: 2 },
      'who are you': person,
      'a server you have': { ...person, saved: true, hasPassword: true, lanAddress: 'http://192.168.1.20:13378' },
      'only with OpenID': { ...person, withPassword: false, openId: 'Login with Authentik' },
      'both ways': { ...person, openId: 'Login with Authentik' },
      busy: { ...person, busy: true },
      'no network': { ...address, online: false },
      failed: { ...address, error: 'Failed to contact server. (Error: timeout)' }
    }
  }
}
