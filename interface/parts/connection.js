const fine = { network: 'wifi', metered: false, connecting: false, connected: true, overLan: false, cloudflare: null }

export default {
  label: 'Connection',
  what: 'How the app reaches your server. Only there while you are signed in or connecting.',
  facts: {
    network: 'text · none, wifi or mobile',
    metered: 'yes/no · you pay for what you use',
    connecting: 'yes/no',
    connected: 'yes/no · to the server',
    overLan: 'yes/no · directly at home, not through the internet',
    cloudflare: 'text? · ok, mismatch (at home, but something still went through Cloudflare) or expired (sign in again). Empty without Cloudflare'
  },
  act: {
    explain: { label: 'What does this mean?', what: 'Says it in words' },
    explainCloudflare: { label: 'About Cloudflare', what: 'Says it in words', when: (facts) => facts.cloudflare !== null }
  },
  states: {
    fine,
    'at home': { ...fine, overLan: true },
    'mobile data': { ...fine, network: 'mobile', metered: true },
    connecting: { ...fine, connecting: true, connected: false },
    'no network': { ...fine, network: 'none', connected: false },
    'server gone': { ...fine, connected: false },
    'through Cloudflare': { ...fine, cloudflare: 'ok' },
    'Cloudflare login expired': { ...fine, cloudflare: 'expired' }
  }
}
