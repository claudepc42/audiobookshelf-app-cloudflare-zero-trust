<script>
import Official from '@/components/modals/rssfeeds/RssFeedModal.vue'
import { borrow } from '@/interface/loader/borrow'

// What the directories are told: as it was opened, or as you are filling it in
const about = (vm) => (vm.currentFeed ? vm.currentFeed.meta : vm.metadataDetails) || {}
const change = (vm, changes) => (vm.metadataDetails = { ...vm.metadataDetails, ...changes })

export default borrow(Official, {
  part: 'rss-feed',
  layer: true,
  uses: ['show', 'rssFeedEntity', 'currentFeed', 'fullFeedUrl', 'demoFeedUrl', 'newFeedSlug', 'metadataDetails', 'preventIndexing', 'ownerName', 'ownerEmail', 'userIsAdminOrUp', 'isHttp', 'hasEpisodesWithoutPubDate', 'linkCopied', 'processing', 'openFeed', 'copyToClipboard', 'closeFeed'],
  facts: {
    name: (vm) => vm.rssFeedEntity.name || '',
    live: (vm) => !!vm.currentFeed,
    address: (vm) => (vm.currentFeed ? vm.fullFeedUrl : vm.demoFeedUrl),
    slug: (vm) => vm.newFeedSlug || '',
    unlisted: (vm) => !!about(vm).preventIndexing,
    owner: (vm) => about(vm).ownerName || '',
    email: (vm) => about(vm).ownerEmail || '',
    admin: (vm) => !!vm.userIsAdminOrUp,
    insecure: (vm) => vm.isHttp,
    undated: (vm) => vm.hasEpisodesWithoutPubDate,
    copied: (vm) => vm.linkCopied,
    busy: (vm) => vm.processing
  },
  act: (vm) => ({
    typeSlug: (text) => (vm.newFeedSlug = text),
    toggleUnlisted: () => change(vm, { preventIndexing: !vm.metadataDetails.preventIndexing }),
    typeOwner: (text) => change(vm, { ownerName: text }),
    typeEmail: (text) => change(vm, { ownerEmail: text }),
    openFeed: () => vm.openFeed(),
    copy: () => vm.copyToClipboard(vm.fullFeedUrl),
    closeFeed: () => vm.closeFeed()
  })
})
</script>
