<script>
import Official from '@/pages/stats.vue'
import Chart from '@/components/stats/DailyListeningChart.vue'
import YearInReview from '@/interface/borrowed/stats/YearInReviewBanner.vue'
import { borrow } from '@/interface/loader/borrow'

const days = (vm) => vm.listeningStats?.days || {}

export default borrow(Official, {
  part: 'stats-page',
  holder: { class: 'theme-screen' },
  uses: ['listeningStats', 'userItemsFinished', 'totalDaysListened', 'totalMinutesListening', 'mostRecentListeningSessions', 'showYearInReviewBanner'],
  facts: {
    loading: (vm) => !vm.listeningStats,
    finished: (vm) => vm.userItemsFinished.length,
    days: (vm) => vm.totalDaysListened,
    minutes: (vm) => vm.totalMinutesListening,
    // The app's own chart knows how to count this
    inARow: (vm) => Chart.computed.daysInARow.call({ $addDaysToToday: vm.$addDaysToToday, $formatJsDate: vm.$formatJsDate, listeningStatsDays: days(vm) }),
    week: (vm) =>
      Array.from({ length: 7 }, (_, i) => vm.$addDaysToToday(i - 6)).map((date) => {
        const id = vm.$formatJsDate(date, 'yyyy-MM-dd')
        return { id, day: date.getTime(), seconds: days(vm)[id] || 0 }
      }),
    sessions: (vm) => vm.mostRecentListeningSessions.map(({ id, mediaMetadata, updatedAt, timeListening }) => ({ id, title: mediaMetadata?.title || '', when: updatedAt, seconds: timeListening || 0 })),
    yearIsOver: (vm) => vm.showYearInReviewBanner
  },
  parts: {
    'year-review': { draw: (h) => h(YearInReview) }
  }
})
</script>
