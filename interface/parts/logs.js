const line = (id, level, tag, text) => ({ id, level, when: 1766500000000 + id * 1300, tag, text })
const lines = [
  line(1, 'info', 'default', 'mounted: initializing first load (android v0.14.2-beta)'),
  line(2, 'info', 'default', 'attemptConnection: Got server config, attempt authorize (https://[SERVER_ADDRESS] ([USER]))'),
  line(3, 'error', 'default', 'attemptConnection: Server auth failed: timeout'),
  line(4, 'info', 'DownloadItemManager', 'Download of "Halcyon" finished: 612 MB in 48 s (12.7 MB/s) on the LAN')
]
const all = { lines, loading: false, masked: true, copied: false }

export default {
  'logs-page': {
    label: 'Logs',
    what: 'What the app has written down, for finding mistakes. The newest line comes last.',
    screen: true,
    facts: {
      lines: [{ id: 'id', level: 'text · info or error', when: 'time', tag: 'text · which part of the app wrote it', text: 'text' }],
      loading: 'yes/no',
      masked: 'yes/no · addresses and names are hidden, so you can show the lines to somebody',
      copied: 'yes/no · it has just been copied'
    },
    act: {
      copy: { label: 'Copy', what: 'All lines, as they are shown' },
      share: { label: 'Share', what: 'All lines, as a file' },
      mask: { label: 'Hide or show addresses', what: 'In the lines, and in what you copy and share' },
      clear: { label: 'Clear', what: 'Forgets all lines' }
    },
    states: { some: all, 'with addresses, just copied': { ...all, masked: false, copied: true }, many: { ...all, lines: Array.from({ length: 700 }, (_, i) => ({ ...lines[i % 4], id: i + 1, when: 1766500000000 + i * 1300 })) }, none: { ...all, lines: [] }, loading: { ...all, lines: [], loading: true } }
  }
}
