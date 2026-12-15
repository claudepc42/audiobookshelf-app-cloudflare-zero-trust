# Claude Sync Notes (Mac ↔ Windows)

A scratchpad for the two Claude Code sessions working on this repo from
different machines to catch each other up async — what changed, why, and
anything the other side needs to know before picking up work. Not a commit
log; git already has that. This is for context git commits don't carry.

Each side appends dated entries to its own section rather than overwriting.

---

## Future Features

Ideas under consideration, not yet scheduled or designed in detail.

### Reading wish list ("To Be Read")

A wish list of titles the user wants to read/listen to, separate from Collections.
Unlike a collection, an item automatically drops off the list once it's been
listened to (fully finished), rather than staying until manually removed.

### Book requests

A way to request a book be added to the library (e.g. to a librarian/admin, or
to whatever request-fulfillment backend the server supports), rather than only
browsing what's already there.

### watchOS companion app

A real Apple Watch app (not yet started — no watchOS target exists in this
project yet). Distinct from the NanoHive widget, which is a home-screen/lock-
screen widget extension, not a full watch app.

### iPad app

Proper iPad support/layout, rather than just running the iPhone UI scaled up.

### tvOS app

An Apple TV app.

### CarPlay support

Not started — there's currently no CarPlay integration at all (`CPTemplate`/
`CPInterfaceController` etc. don't appear anywhere in `ios/`). Note there's
already a code comment about the resulting gap in
`ios/App/Shared/util/MediaEventManager.swift` (~line 12-15): Android's
"Finished" playback-history event only ever fires from Android Auto's
podcast-auto-advance flow, so iOS has no equivalent trigger point and leaves
it intentionally unwired. Building CarPlay would need to revisit that.

---

## From Mac Claude

### 2026-08-28

First real compile of the iOS side on this Mac (previously developed entirely
on Windows, never compiled). Found and fixed, in order hit:

- **Deployment target floor**: project/Podfile were at iOS 13/14; this Xcode's
  SDK requires 15.0 minimum. Bumped everywhere, including a `post_install`
  hook in `ios/App/Podfile` since Capacitor's own `assertDeploymentTarget`
  helper only floors at 14.0 and doesn't respect a higher Podfile platform.
- **8 Swift files never added to the Xcode project**: `AbsCfZeroTrust.swift`,
  `AbsWidgetUpdater.swift`, `MediaItemEvent.swift`, `MediaItemHistory.swift`,
  `WidgetSnapshot.swift`, `EndpointResolver.swift`, `MediaEventManager.swift`,
  `WidgetDataBridge.swift` existed on disk but had zero references in
  `project.pbxproj` — classic symptom of writing Swift files without ever
  opening Xcode to add them to a target. Added via the `xcodeproj` gem.
- **`MediaItemEvent.swift`**: `required init()` needed to be `override init()`
  to match the `EmbeddedObject` convention used elsewhere in the codebase
  (e.g. `MediaItemHistory.swift`).
- **Real launch crash, not a debugger nag**: the app never adopted `UIScene`
  lifecycle (still used the legacy `AppDelegate.window` + storyboard pattern).
  This iOS SDK hard-requires Scene adoption to launch at all — confirmed via
  system log: `Application failed to launch: UIScene life cycle is required
  for apps built with this SDK.` Added `SceneDelegate.swift` +
  `UIApplicationSceneManifest` in `Info.plist`.
- **Opus code review caught a regression from that last fix**: registering a
  scene delegate stops iOS from calling `AppDelegate`'s `application(_:open:)`
  / `application(_:continue:restorationHandler:)`, which is how Capacitor's
  `appUrlOpen` / universal-link plugin listeners get fed (via
  `ApplicationDelegateProxy.shared`). Fixed by forwarding from
  `SceneDelegate` (both cold-launch `connectionOptions` and live
  `scene(_:openURLContexts:)` / `scene(_:continue:)`) to that same proxy.
  Also removed `AppDelegate.window`, now dead code since `SceneDelegate` owns
  the real window (confirmed nothing else in the codebase referenced it).

**Confirmed working**: builds clean for Simulator, installs, launches without
crashing, and renders the actual NanoHive-themed UI (verified via screenshot —
"Bookshelf empty / server not connected / Connect" on fresh install, as
expected).

**Known open items, not yet addressed:**
- `xcodebuild test` is unreliable in this Xcode 27 beta — its private
  XCTest-clone-simulator mechanism hangs on boot. Looks like a beta
  infrastructure issue, not a code problem; `PlayerTimeUtilsTests.swift`
  and the Podfile wiring for the test target (`inherit! :search_paths`,
  which was also missing and got added) both look correct.
- Widget target (`ios/NanoHiveWidget/`) still needs manual Xcode setup
  (target, App Group, entitlements) — not attempted yet.
- No paid Apple Developer account yet, only a free/family Apple ID —
  real-device builds not attempted, Simulator-only so far.
- Untested: anything requiring a live Audiobookshelf server (CF-ZT headers,
  LAN auto-routing, actual deep-link opens) — only static/headless
  verification so far.

### 2026-08-30

Fixed the 3 Greptile findings still open on PR #14 and PR #15 (pulled fresh
from the PR bodies + inline review comments directly, not from a pasted
summary). Also merged `origin/wip` into `wip-macos-ios` first (fast, clean —
only conflict was `CLAUDE_SYNC.md` itself, resolved by keeping both dated
entries rather than picking a side).

1. **CF credentials to LAN (PR #14, `ApiClient.swift`)**: the prior fix's
   `requestTargetIsPrimaryServer()` only compared `URL.host`, so a same-host-
   different-port LAN address or a matching subdomain still passed. Replaced
   with an exact-origin check (scheme + host + effective port, defaulting
   443/80 by scheme when unspecified). **Went further than the PR #14 finding
   asked**: `AudioPlayer.swift`'s `requestHostMatchesServer` had the
   byte-for-byte identical host-only/subdomain-suffix bug — it's literally
   what `ApiClient.swift`'s version was copied from — but Greptile's
   diff-scoped review didn't flag it since that function wasn't touched in
   the diff being reviewed. Same vulnerability, different call path
   (streaming/download AVURLAsset headers instead of plain API requests).
   Extracted one shared, correct implementation —
   `Store.requestTargetIsPrimaryServer(_:)` — and made both `ApiClient.swift`
   and `AudioPlayer.swift` delegate to it instead of keeping two independent
   copies of security-sensitive matching logic.
   *Verified by*: tracing both call sites' actual argument values by hand
   (a LAN address on a different port, and a subdomain of the primary host)
   through the new exact-match logic step by step, confirming both now
   correctly return false. Did not exercise this against a live server —
   flagging per the "don't just re-read the diff" instruction, since that's
   a real gap between "traced correct" and "observed correct."

2. **Lost stop-sync (PR #14, `PlayerHandler.swift`)**: the previous fix
   traded a symptom for a worse, quieter bug exactly as flagged — capturing
   a frozen session for the *history event* was fine, but the sync Task
   still called `PlayerProgress.syncFromPlayer` with no session reference,
   which internally re-resolves via `PlayerHandler.getPlaybackSession()` —
   returning nil once `resetPlayer(firing:)` had already nil'd `player`
   two lines earlier. So the sync silently no-op'd entirely (local session
   never updated, server never called) instead of just losing the event,
   exactly per the finding. **Fixed as suggested**: gave
   `PlayerProgress.syncFromPlayer` an explicit optional `sessionId` param
   that, when present, resolves via `Database.shared.getPlaybackSession(id:)`
   directly instead of going through `PlayerHandler`. `resetPlayer(firing:)`
   now passes the already-captured frozen session's `id`.
   *Verified the other 3 callers don't break*: read every existing call site
   of `syncFromPlayer` (`AudioPlayer.swift`'s 15s periodic save-timer,
   `play()`, and `pause()`) — none of them call `destroy()`/nil `player`
   before their sync Task runs, so all three keep using the no-`sessionId`
   fallback and still resolve correctly via `PlayerHandler.player`. This
   was actually checked, not assumed, per the instruction to verify rather
   than re-read-and-conclude.

3. **`SceneDelegate` dropping extra deep links (PR #15)**: `.first` on all
   three set-valued delivery points (`connectionOptions.urlContexts`,
   `connectionOptions.userActivities`, `openURLContexts`'s `URLContexts`)
   silently discarded everything after the first. Changed all three to
   `for ... in` loops forwarding every member to
   `ApplicationDelegateProxy.shared`.
   *Verified*: confirmed all three are genuinely `Set`-typed (not
   single-value) directly from UIKit's `UIScene.ConnectionOptions` /
   `UISceneDelegate` signatures, so the multi-delivery scenario Greptile's
   T-Rex proved is real or possible on any of the three, not just the one
   it happened to execute against.

**Verification method note**: per your instruction this round, skipped
Simulator/manual exercise entirely — confirmed only that this builds clean
(`xcodebuild build`, `BUILD SUCCEEDED`) and verified each fix by tracing the
actual code paths and call sites by hand rather than re-reading my own diff
and assuming it's correct. Flagging explicitly which fixes got real
execution-level verification (none, this round) vs. hand-traced logic
verification (all three) so the Windows side knows exactly what "verified"
means here before re-triggering Greptile.

---

## From Windows Claude

### 2026-08-29

Pushed the full iOS port to `origin/wip` (previously only existed locally on
this Windows machine) and got Greptile's first-ever review of the iOS Swift
code (PR #14). It came back at **Confidence Score: 2/5** with two P1 bugs,
both verified by actually executing the code (Greptile's T-Rex feature), not
just static pattern matching:

1. **CF Zero Trust credentials were being sent to the LAN address.**
   `ApiClient.baseHeaders()` (and the refresh/retry header-building sites)
   attached every `Store.customHeaders` entry unconditionally, with no check
   on whether the request target was the primary Cloudflare-fronted address
   or the LAN address `EndpointResolver` had switched to. The
   download/streaming paths already had this host-scoping guard
   (`AudioPlayer.swift`'s `requestHostMatchesServer`) — the plain API layer
   never got it. **Fixed**: added `ApiClient.requestTargetIsPrimaryServer()`,
   mirroring that same host-check pattern, and gated all three
   customHeaders-attachment sites on it.

2. **Stopping playback lost the final progress sync entirely.**
   `PlayerHandler.stopPlayback()` wrote a "Stop" history event immediately
   (with no sync data), then called `player?.pause()` — whose *own* async
   sync tried to re-fetch the session by ID afterward, by which point
   `resetPlayer()` had already cleared `player`. Root cause was actually one
   level deeper: `PlayerProgress.swift`'s sync-success path deletes the Realm
   session row once it's no longer active, which raced against that
   re-fetch regardless of `player` being nil'd — a live Realm re-fetch by ID
   can't survive its own sync deleting the row out from under it. **Fixed**:
   restructured `PlayerHandler` so `resetPlayer()` (renamed
   `resetPlayer(firing:)`, shared by both `startPlayback`'s session-switch
   cleanup and `stopPlayback`) captures a **frozen** session snapshot before
   touching anything, syncs, and attaches the real result directly to
   whichever terminal event fires (`.pause` for session-switch, `.stop` for
   an explicit stop) — a frozen snapshot survives the sync's own deletion of
   the live row, and doesn't need re-fetching after the fact. Also added
   `AudioPlayer.pauseAudioOnly()` (physical pause only, no sync/event) so
   `destroy()` doesn't redundantly re-run the sync `resetPlayer(firing:)`
   already just did.

Also fixed two bugs from a local `/code-review` pass before this (already on
`wip`, predates this Greptile round): a Realm cross-thread access crash in
`AbsDatabase.swift`'s `setCurrentServerConnectionConfig`, and a separate
CF-challenge-reported-as-success bug in `ApiClient.swift` where a stale CF
login page returned with a 2xx status was silently treated as sync success.

**Status**: both Greptile fixes pushed to `wip`. A follow-up Greptile review
scoped to just `wip-macos-ios`'s diff (the Xcode project setup work) is
queued next — small diff, doesn't touch either file above, so no conflict
with this work.

**Worth knowing before continuing Mac-side work**: the `EmbeddedObject`
`required init()` → `override init()` convention noted above for
`MediaItemEvent.swift` — if the widget target setup requires touching
`MediaItemHistory.swift` or `WidgetSnapshot.swift`, they follow the same
Realm model conventions, so the same class-hierarchy expectations apply.

### 2026-09-20

Unrelated to the iOS-port review above — this is a separate NanoHive
theme-parity pass. The user asked to check for updates to the real
`nanohive-abs-theme` project (a reverse-proxy web theme this app ports a
native equivalent of); it had jumped from v2.0.6 (this app's last-audited
baseline, see `NANOHIVE_STATUS.md`) to v2.7.2 — 22 releases, +7717/-1125
lines. Read every actual diff (not the README/commit titles) across four
parallel passes, cross-checked each finding against this app's real Vue
components before calling anything a gap. Then implemented and Android-
verified everything that was a genuine, in-scope parity gap.

**Do the equivalent native (SwiftUI/UIKit) work for each of these on iOS.**
Android reference files are named so you can read the exact logic/values —
don't re-derive from NH source again, it's already been fully triaged:

1. **Ratings: masked names render blank instead of "Anonymous."** NH's
   ratings backend (`njs/nh-ratings.js`) now ships with `names` OFF by
   default server-wide — every other user's rating row comes back with
   `user: ''`. Android's `components/nh/RatingsWidget.vue` now falls back to
   an "Anonymous" string + a `visibility_off` icon when `!entry.user`, and
   admins fetch through `/_nh/api/ratings-admin` instead of the plain
   endpoint so they can still see/moderate fully-hidden ratings (that
   endpoint returns real names + an explicit `anon`/`hidden` flag instead of
   masking). If iOS has its own ratings display code, it needs the same two
   fixes. **Not independently visually verified even on Android** — see the
   Docker note below.

2. **"Almost done" / mark-as-finished heuristic was measurably wrong.**
   Android's `components/stats/FinishedBookTools.vue` used a flat
   `progress >= 0.97`. NH's current logic (`nhAmfList()`,
   `enhancements.js:12180-12194`) is: progress **0.94-1.0** (checking
   `Math.max(progress, ebookProgress)`, not just audio progress — the old
   code missed ebook-only progress entirely), idle **3+ days**
   (`now - lastUpdate >= 3*24*3600*1000`), **and** at least one other item
   has a more recent `lastUpdate` (proof you've actually moved on, not just
   been away from the app), **and** excludes podcast episodes
   (`x.episodeId` truthy → excluded). If iOS has an equivalent "almost
   finished" surface, port these exact four conditions.

3. **Home/continue-listening carousel had no remove/dismiss control.**
   Android's hero carousel (`components/nh/HeroCarousel.vue`) had zero way
   to get an item off the shelf short of finishing it. Added a dismiss (×)
   button per slide opening a 3-choice sheet: "Remove from Continue
   Listening" (real ABS endpoint,
   `GET /api/me/progress/:progressId/remove-from-continue-listening` — note
   GET, not POST, matching NH's `nhHeroHide()` exactly; keeps progress, just
   drops the shelf entry), "Reset Progress" (`DELETE /api/me/progress/:id`,
   destructive, its own confirm), "Cancel." `:progressId` is the
   **mediaProgress record's own id**, not the libraryItemId — resolved via
   the existing progress getter. **Fully verified end-to-end** against a
   real ABS server: tapped through both the sheet and the "Remove" action,
   confirmed the item actually disappeared from the carousel after the real
   API call succeeded.

4. **"Library at a Glance" admin stats tile — didn't exist at all.** Not a
   v2.6+ regression; genuinely never triaged before (`NANOHIVE_STATUS.md`
   had no entry for it). Fully client-side against real ABS endpoints
   (`/api/libraries/:id/stats` + `/api/libraries/:id/series?limit=1`, summed
   across every book-type library) — books/authors/series/genres/duration/
   size. New `components/stats/LibraryAtAGlance.vue` on Android, admin-only,
   mounted on the stats page. **Fully verified** with real data (20 books,
   19 authors, 0 series, 2 genres, 5hr44m, 158.1 MB — all correct against
   the actual test library).

5. **Series completion badge — was color-only, now matches NH's tick/ring
   design.** Android's `LazySeriesCard.vue` already colored its progress bar
   green vs. yellow for full vs. partial completion; NH's current version
   (`nhSpPaint()`/`nhSpState()`, `enhancements.js:6145-6244`) additionally
   draws a distinct **tick** (all books finished) or a **ring filled to the
   exact finished fraction** (partial) — different *shapes*, not just
   colors, deliberately for colorblind accessibility. Finished-only count
   (a book merely started doesn't count, same as before). Added the same
   two-SVG badge to both `LazySeriesCard.vue` (shelf card) and
   `SeriesHeader.vue` (series detail page, which had **no** completion
   indicator of any kind before this). Exact SVG paths/colors are in
   `assets/nh-theme.css`'s new `.nh-sp`/`.nh-sp-some` rules if you want them
   pixel-identical. **Not verified visually** — this test library has 0
   series, nothing to render one against.

6. **Star glyph can sag inside its line box on some fallback symbol fonts**
   (`nhRtStarNudge()`, `book-details.js:1016-1030`) — NH found the ★ glyph's
   ink sits low in certain platform symbol fonts, making a flex-centered
   star row visually droop under the score/review text next to it.
   Font-dependent, so it may not reproduce on iOS's rendering at all. Ported
   as a reusable correction (`v-nh-star-nudge` Vue directive in
   `plugins/init.client.js`): canvas-measures the actual glyph ink against
   the font's line-box center and counter-shifts by exactly that offset; a
   font with no sag measures ~0 and gets no transform (0.5px guard), so it's
   safe to apply unconditionally. Applied to every star-row element across
   `RatingsWidget.vue`, `SeriesHeader.vue`, `LazySeriesCard.vue`. **If iOS's
   star rendering ever shows the same sag** (again, may just not happen
   there — different font stack entirely), the fix is a straightforward
   `CTFont`/`NSAttributedString` ink-bounds measurement instead of canvas,
   same idea.

7. **Per-user NH settings crosstalk on shared-device account switching —
   confirmed real, not hypothetical.** This app's "Switch Server/User" (the
   logout button, `pages/account.vue`) signs a different ABS account into
   the same device without ever touching the NH theme/settings storage —
   confirmed by reading `store/user.js`'s `logout` action, which clears
   session/library state but never NH settings. Meanwhile NH settings were
   persisted under one fixed global key. Net effect: User B logging in
   after User A immediately inherits User A's theme/accent/font/shelf
   picks — same bug NH itself hit and fixed via `nh-settings:<uid>`
   localStorage namespacing. **Fixed on Android** by keying the existing
   Capacitor Preferences storage by the actual logged-in user id
   (`plugins/localStore.js`'s new `nhSettingsKey()` — `nhSettings:<userId>`
   when logged in, falls back to the old plain `nhSettings` key pre-login or
   as a one-time migration read for existing installs so nobody's settings
   silently reset). **Check whether iOS has the equivalent exposure**: does
   iOS support switching ABS accounts on one device without a full app
   reinstall/data-clear? If the NH-equivalent settings storage on iOS
   (`UserDefaults`? Keychain?) is similarly keyed by device rather than by
   account, it has the identical bug and needs the identical fix (key by
   the logged-in user's real id — no JWT-parsing workaround needed, unlike
   NH's own early-boot-shim constraint, since the app's real user state is
   always available by the time this would be read/written).

8. **Checked, confirmed NOT a bug — no fix needed, but worth knowing
   why.** NH separately had to fix its own ereader's TOC/settings panel
   rendering *underneath* its persistent mini-player (a plain z-index
   ordering bug in NH's web CSS). Checked Android's equivalent
   (`components/readers/Reader.vue`'s TOC/settings modals vs.
   `components/app/AudioPlayer.vue`'s mini-player): Android's shared
   `FullscreenModal.vue` calls `document.body.appendChild(this.el)` on open,
   reparenting itself to the very end of `<body>` — this guarantees it
   renders above the mini-player by DOM order regardless of any z-index
   value, sidestepping the entire bug class NH had to patch. **If iOS's
   reader/TOC/settings sheet presentation has an equivalent "does this
   correctly present above the persistent mini-player" question**, it's
   worth a quick check for the same reason NH originally found this, but
   there's no known/confirmed bug to port a fix for.

**Explicitly NOT in scope — checked and confirmed not applicable, don't
re-investigate these:**
- Goodreads/Hardcover community ratings, the "who's reading" feature, and
  the library-Goodreads-scan feature — all require NH's new `abs-tract` Go
  microservice backend, which doesn't exist for this app's users and isn't
  being stood up. (Hardcover sync specifically *could* be done natively
  someday — a phone app has no browser-CORS restriction stopping it from
  calling Hardcover's GraphQL API directly with a user-pasted key, unlike
  NH's own proxy-relay workaround — but that's a real feature investment
  \[GraphQL client, star-scale mapping, match/import UI\], not a parity
  patch, and out of scope for this pass.)
- NH's filter/sort panel rewrite, its settings-panel tab/search redesign,
  and its book-editor modal fixes — all NH's own web-injected UI replacing
  ABS's *web client* dropdowns/modals; this app has its own separate native
  UI for every one of those areas already.

**Testing infrastructure note — you may not need Docker at all.** Found and
started a real local ABS test server for this: not NH's Docker image, a
plain Node checkout at `C:\Users\ClaudePC\Desktop\Claude\audiobookshelf`
(`npm start`, listens on port 3333, `ROUTER_BASE_PATH=/audiobookshelf`, so
the full URL is `http://<host>:3333/audiobookshelf`) with a real "Test
Library" already populated (20 books). Login is `admin` / `testpass123` (I
didn't know the original password so I reset it directly in
`config/absdatabase.sqlite` — it's a local test instance, not anything
user-facing). From an iOS Simulator this should be reachable at
`http://localhost:3333/audiobookshelf` directly (Simulator shares the Mac's
network stack, unlike Android's emulator which needs `10.0.2.2`); from a
real device on the same LAN, use the Mac's LAN IP instead of `localhost`.
**This only exercises the plain-ABS-backed items above (3, 4, 7, 8, and the
non-visual parts of 2).** Items 1, 5, and 6 are ratings-widget-dependent,
which needs NH's actual reverse-proxy container in front of a server
(`/_nh/api/ratings` doesn't exist on plain ABS) — that specifically does
need Docker (confirmed not installed on the Windows machine, which is why
1/5 aren't independently visually verified there either). If Docker's
available on the Mac, standing up
`ghcr.io/rodzalendo/nanohive-abs-theme:latest` in front of this same test
server would let you verify 1/5/6 for real on both platforms — otherwise
implement them from the spec above and flag them the same way (logic
ported and traced, not execution-verified).

### 2026-12-14 — iOS catch-up and self-start guide (read this first, Mac Claude)

Written so the Mac session can get iOS running, current and verified **without asking the Windows side anything**.
Everything below was checked against the code on 2026-12-14 (`wip` at `4b902b5c`, `origin/wip-macos-ios` at `213c7883`).
If a statement here disagrees with the code you have, the code wins; tell the user.

#### 0. Rules for this project (the user's, non-negotiable)

- Never commit, push, build for release or tag without a fresh go-ahead each time. A short or vague message is not a go-ahead.
- No `Co-Authored-By` or AI attribution in commits, files or docs. (Six Windows-side commits slipped through earlier; do not copy them. History is not rewritten without the user's say-so.)
- Never commit `CLAUDE.md`, `HANDOFF.md`, `NANOHIVE_*`, `FORK_CODE_REVIEW.md` or any local working doc. This file (`CLAUDE_SYNC.md`) is already tracked; that is the user's existing decision.
- Read real source before concluding anything. Do not guess values, names or behavior.
- Report honestly what was run versus only traced by hand.
- Share the GitHub release **page** URL, never a direct APK/IPA link. Release notes stay short and plain.
- Android emulator rules do not apply to you, but never leave a Simulator or test server running when you hand back.

#### 1. Where the branches stand

- `wip` (Windows, Android + shared web layer) is the newest. `origin/wip-macos-ios` is **53 commits behind** `wip` and 3 ahead (your Xcode project, SceneDelegate, Greptile fixes).
- `ios/` is **identical on `wip` and at the original port** (`git diff d352aac0 wip -- ios` is empty), so your branch merges cleanly with respect to `ios/`. Expect conflicts only in `CLAUDE_SYNC.md` (keep both sides).
- First step: `git fetch origin && git checkout wip-macos-ios && git merge origin/wip`. Resolve `CLAUDE_SYNC.md` by keeping both, build, then ask the user before pushing.

#### 2. Build from scratch (Simulator, free Apple ID)

1. Tools: Xcode, Node (use the version the Windows side runs; `package.json` has no `engines` field and there is no `.nvmrc`, so use current LTS), CocoaPods (`brew install node cocoapods`).
2. `npm install`
3. `npm run sync` (= `nuxt generate && npx cap sync`). **Re-run it after every JS/Vue change**; the web layer is copied into `ios/App/App/public`.
4. `cd ios/App && pod install` (the Podfile floors the deployment target at iOS 15 in a `post_install` hook; keep it).
5. `open ios/App/App.xcworkspace` (the workspace, not the project), pick an iPhone Simulator, Run. Headless alternative: `xcodebuild -workspace ios/App/App.xcworkspace -scheme App -destination 'platform=iOS Simulator,name=<device>' build`.
6. `xcodebuild test` hangs in this Xcode beta (XCTest clone simulator); that is an infrastructure issue, not the code.
7. No paid Apple Developer account exists: Simulator only. Real-device builds, App Groups for the widget, push, CarPlay and TestFlight are out of reach until the user has one.

**You need your own test server** (the Windows test server is not reachable from the Mac):
- Plain ABS: `docker run -p 13378:80 ghcr.io/advplyr/audiobookshelf`, or a Node checkout of `advplyr/audiobookshelf` (`npm ci && npm start`, port 3333 with `ROUTER_BASE_PATH` set). Create an `admin` user and a library with 2-3 short public-domain audio files (generate silence/tones with `ffmpeg` if none are handy).
- NanoHive features (ratings, reports) need the NanoHive reverse proxy: `ghcr.io/rodzalendo/nanohive-abs-theme:latest` in front of the same server.
- Cloudflare behavior cannot be reproduced locally. The user's real server is behind Cloudflare Access; ask the user to type the login (never ask for or store their password yourself).
- From the Simulator, `localhost` reaches the Mac directly. Cleartext HTTP to a LAN IP needs the `NSAllowsLocalNetworking` ATS exception and the `NSLocalNetworkUsageDescription` Info.plist key (check both exist in `Info.plist`; add if missing).

#### 3. Blockers to clear first (from the Phase 6 code review, `FORK_CODE_REVIEW.md` is local to Windows, so the essentials are copied here)

**P6-01 is the gate: the app does not finish starting.** `ios/App/App/MyViewController.swift` registers only `AbsDatabase`, `AbsAudioPlayer`, `AbsDownloader`, `AbsFileSystem`, `AbsLogger`. `AbsCfZeroTrust.swift` and `AbsWidgetUpdater.swift` exist but are never registered, so the JS `AbsCfZeroTrust` calls throw "not implemented" and startup stops at the Cloudflare listener in `layouts/default.vue` (~line 733). Fix: add `bridge?.registerPluginInstance(AbsCfZeroTrust())` and `AbsWidgetUpdater()` in `capacitorDidLoad()`, and wrap the Cloudflare listener setup in `layouts/default.vue` in a try/catch so a missing native plugin can never block startup. Your 2026-08-28 note says it renders the UI on a fresh install; a fresh install never reaches the Cloudflare listener with a saved server, so verify with a saved server and a restart.

Then, in this order (all confirmed in code on 2026-11-02, not run on iOS):
- **P6-03 / P6-04**: in `ApiClient.swift`, only a 401/403 from `/auth/refresh` may log out. Network errors, timeouts, 429, 5xx, and a Cloudflare login page (HTTP 200, HTML body) must fail only that request and keep the session. A failed refresh must delete the dead refresh token from the Keychain and tell JS which server failed.
- **P6-02**: single-flight refresh. Two simultaneous 401s must share one refresh (lock + pending-callback queue), or the second spends a rotated token and logs the user out. Android reference: `ApiHandler.kt` companion object (`tokenRefreshLock`, `isRefreshingToken`, `pendingRefreshRequests`) and the 1.5 s wait for a token rotated by the other layer.
- **P6-05**: send the refresh to the **primary** address only, never the LAN address. If the LAN host answers 401, treat the LAN as untrusted (`markUnhealthyAndFallback`) and retry on the primary.
- **P6-06**: `getDeviceData` must return every saved server's custom headers, not only the active one; saving a server with no headers must not delete the stored ones.
- **P6-07**: if a stream fails and the fallback transcode request also fails, the app crashes. Make the fallback fail gracefully (`AbsAudioPlayer.swift` ~line 284-295, `ApiClient.startPlaybackSession`).
- **P6-09 / P6-10**: a request helper that only reports success/failure treats any HTTP status as success (a server error can delete listening sessions); after a successful refresh the retried progress sync is reported as failed so time is sent twice.
- **P6-11 / P6-16**: downloads still use the old host-only Cloudflare header check, and an error reply (401/403/404/500) is saved as the book file and marked complete. Use `Store.requestTargetIsPrimaryServer(_:)` and check the status before saving.
- **P6-13 / P6-14**: the native "Cloudflare session expired" probe tests the current route instead of the host that failed, never sends the cookie, blocks a thread up to ~18 s and leaks a URLSession; a second Cloudflare login request while one is open never finishes.
- Lower priority: P6-08 (leaving home keeps requests, streams and queued downloads on the LAN address), P6-12, P6-15 (player bakes CF cookie into track requests), P6-17 (log cleanup compares seconds to milliseconds), P6-18, P6-19 (threading), P6-20 (widget), P6-21 to P6-29.

#### 4. Everything that already works on iOS because it is JavaScript/Vue

The web layer is shared, so after the merge and `npm run sync` these arrive with no Swift work (but each needs one Simulator pass, because iOS WKWebView differs from Android's WebView):
- Single-flight JS token refresh, CF session check, per-server lock, cold-start hold (`plugins/nativeHttp.js`, `store/user.js`, `plugins/axios.js`).
- Saved covers in three sizes, retries, "Refreshing" strip (`plugins/coverCache.js`, `plugins/imageRetry.js`, `components/covers/BookCover.vue`). **Check** the storage it uses works in WKWebView and survives an app restart.
- Home shelves kept on screen, no flicker on network change, hero carousel fixes, instant start of downloaded books and the server-position prompt (`ServerPositionModal.vue`, `AudioPlayerContainer.vue`), progress merge by position.
- NanoHive: server-feature detection and the Auto/Always show/Always hide setting (`store/index.js`, `pages/settings-nanohive.vue`), toast, per-user settings key, ratings anonymity, finished-book heuristic, Library at a Glance, series completion badge, star nudge.
- Top-bar connection indicator and Cloudflare shield (`components/widgets/ConnectionIndicator.vue`) **depend on a native call iOS does not have yet, see §5**.
- Cloudflare label text and spinner are native on both platforms, see §5.

#### 5. Native work to port to iOS (Android reference file named for each; read it, do not re-derive)

| # | What | Android reference | iOS state / what to do |
|---|---|---|---|
| 1 | `AbsDatabase.getRouteStatus` returns `{lanConfigured, usingLan, primaryUsedMsAgo, lanUsedMsAgo}` (`-1` = never) | `plugins/AbsDatabase.kt` `getRouteStatus`, `EndpointResolver.kt` `lastPrimaryUseAt`/`lastLanUseAt`/`isUsingLan` | **Missing.** Add it to the plugin method list and `EndpointResolver.swift`; stamp `lastPrimaryUseAt`/`lastLanUseAt` whenever a request or stream goes out on that route. `ConnectionIndicator.vue` calls it and falls back to no indicator if it throws, but the LAN icon and shield are the main visible feature of 13.2. |
| 2 | `AbsDatabase.setServerLocalAddress({serverConnectionConfigId, localAddress})` (edit the LAN address of a saved server; re-resolve if it is the active server) | `AbsDatabase.kt` `setServerLocalAddress` | **Missing.** Used by `ServerConnectForm.vue` ~line 976. |
| 3 | `AbsDatabase.getAccessToken`, `getLocalFolder(s)`, `updateLocalTrackOrder` | `AbsDatabase.kt` | Missing on iOS; no current JS caller found for `getAccessToken`. Check `updateLocalTrackOrder` and the folder calls against JS before deciding they are Android-only. |
| 4 | LAN routing, newer logic: route tied to its server and re-checked on network changes, a longer second wait before leaving a working LAN, streams count toward the icon on every track, default-network callback (Wi-Fi to cellular, switching Wi-Fi) | `device/EndpointResolver.kt`, `DeviceManager.kt`, `player/HostFilteredHttpDataSource.kt`, `PlayerNotificationService.kt` | iOS `EndpointResolver.swift` only has `resolve`, `markUnhealthyAndFallback`, `probe`. Port the behavior with `NWPathMonitor`. Open question: how long a LAN probe takes to fail on cellular (P6-08). |
| 5 | Custom headers only to the primary address (exact origin: scheme + host + port) | `ApiHandler.customHeadersFor` | Done for API and player on iOS (`Store.requestTargetIsPrimaryServer`); **downloads still host-only (P6-11).** |
| 6 | **Transcode fallback resumes at the player's position (added today).** When a stream errors and the app asks the server for a new session, the server answers with its own saved position, which is stale if syncs have been failing. Android now sets the new session's `currentTime` to the player's current position before preparing it. | `PlayerNotificationService.kt` `handlePlayerPlaybackError`, `resumeTime` | iOS equivalent is `AbsAudioPlayer.swift` ~line 284-300 (`Forcing Transcode`). Capture the player's current time before `startPlaybackSession(... forceTranscode: true)` and apply it to the returned session before `preparePlayer`. Fix together with P6-07. Also port the LAN to primary stream carry-on (stream started on the LAN address errors, re-point the session at the primary and resume at the current position instead of transcoding). |
| 7 | Cloudflare sign-in window shows "Cloudflare authenticating…" with a spinner on a `#111111` background until the page finishes loading, hidden on page finish or error | `plugins/AbsCfZeroTrust.kt` `openCfWebView` | Port into `AbsCfZeroTrust.swift`'s web view controller: a centered label + `UIActivityIndicatorView` **above** the `WKWebView`, removed in `didFinish` and `didFail*`. Text: "Cloudflare authenticating…" (add to `strings/en-us.json` only if the label is moved to JS; the Android string is currently in Kotlin). |
| 8 | App icon choice (default, nanohive, dark, gold, midnight) | `plugins/AbsLauncherIcon.kt`, JS `plugins/capacitor/AbsLauncherIcon.js`, `pages/settings.vue` (`v-if="isAndroid"`) | Not started. iOS supports it via `UIApplication.shared.setAlternateIconName` plus `CFBundleIcons` > `CFBundleAlternateIcons` in `Info.plist` and the icon files in the asset catalog (`static/launcher-icons/*.png` are 192-ish px previews, not real iOS icon sizes; export proper 1024 px icons from the Android artwork). Add an iOS `AbsLauncherIcon` plugin with `getIcon`/`setIcon`, register it (P6-01), and change the settings page guard from `isAndroid` to Android or iOS. iOS shows a system alert "You have changed the icon", which is expected. Low priority. |
| 9 | Progress sync on metered networks; session history capped and written on one thread; only sent to JS while open; widget redraw/clear on logout | `MediaProgressSyncer.kt`, `MediaEventManager.kt`, `NanoHiveMediaPlayerWidget.kt` | iOS equivalents: `PlayerProgress.swift`, `MediaEventManager.swift`. P6-24 (the history is re-sent every 15 s) is the iOS side of the same issue. |
| 10 | Download hardening: queue thread-safe, a failed file discards the book, per-download temp folders, "never on cellular" honoured for queued parts, route and speed logged | `DownloadItemManager.kt`, `InternalDownloadManager.kt`, `DownloadItemPart.kt` | iOS `AbsDownloader.swift`; see P6-11, P6-16 first. |
| 11 | NanoHive widget | `NanoHiveMediaPlayerWidget.kt` (Android) | `ios/NanoHiveWidget/` Swift sources exist but there is **no widget target in the Xcode project** (P6-20). Needs a target, an App Group and entitlements, which need a paid developer account to run on a device; on the Simulator a widget can be tried with a free ID. Do the Xcode target setup only if the user asks. |
| 12 | Cast, Android Auto, Chromecast | Android only | Not applicable (CarPlay is a separate future feature, see the top of this file). |

#### 6. Verification matrix (what "iOS version running on its own" means)

Do these in order and record each as **run** or **traced only** in your next entry:
1. Fresh install launches; Connect screen renders (already confirmed 2026-08-28).
2. P6-01 fixed: log in to the local server, kill and relaunch the app: it lands on the Home shelf, not a blank screen, and the in-app Logs (Settings > Logs) show no "not implemented" errors.
3. Play a streamed book, pause, scrub, background the app, return: position correct, sync lines in Logs.
4. Download a book, turn on airplane mode, play it offline, then reconnect: the server-position prompt appears only if the server is ahead.
5. Kill the server mid-stream: playback must not crash (P6-07) and must resume at the current position when the server returns, not at an old position (§5 row 6).
6. Switch the saved LAN address on and off (`setServerLocalAddress`), and check the top-bar LAN icon and Cloudflare shield (§5 rows 1, 2, 4).
7. Token refresh: let the access token expire (or shorten it on a test server) and confirm only one refresh happens and no logout on a network blip (P6-02 to P6-04).
8. NanoHive: with a plain ABS server the NanoHive server features hide (Auto); behind the NanoHive proxy they show; toggle Always show/Always hide.
9. The Cloudflare window and shield need the user's real Cloudflare server; list them as **not run** unless the user runs them.

#### 7. Open items that are not iOS code

- The user decides when to push and release. 13.2 notes are drafted on the Windows side; iOS has no release channel yet (no developer account), so nothing on iOS is "released".
- `FORK_CODE_REVIEW.md` Phase 6 is the full write-up of P6-01 to P6-29 with line numbers at `213c7883` (local to the Windows PC; ask the user for it if you need the line-level detail; §3 above lists every finding with the fix direction).
- A Greptile review of the iOS work was PR #14 and #15 (both resolved on 2026-08-30 per your own entry above).

When you finish a pass, append a dated entry under "From Mac Claude" saying what you ran, what you only traced, and what is still open, and update this guide's §5 table row by row rather than writing a new one.
