//
//  AudioPlayer.swift
//  App
//
//  Created by Rasmus Krämer on 07.03.22.
//

import Foundation
import AVFoundation
import UIKit
import MediaPlayer
import RealmSwift

enum PlayMethod: Int {
    case directplay = 0
    case directstream = 1
    case transcode = 2
    case local = 3
}

enum PlayerStatus: Int {
    case uninitialized = -1
    case paused = 0
    case playing = 1
}

/// Remembers which login at Cloudflare it was made with, because an item can't be asked for the headers it sends
private class StreamItem: AVPlayerItem {
    var cookie: String?
}

class AudioPlayer: NSObject {
    internal let queue = DispatchQueue(label: "ABSAudioPlayerQueue")

    private var status: PlayerStatus
    // Set while playing, like listeningTimerRunning in MediaProgressSyncer.kt. Listening time counts from here.
    private var listeningSince: Date?
    // Set while it should be playing but is silent for lack of data. That time doesn't count.
    private var silentSince: Date?
    // Where playback is going, until the player is there. Meanwhile it reports the old place or the start of a track.
    private var seekTarget: Double?
    // Set from Play until the player has reached the place to start from. A pause in between has to stop that.
    private var isStarting = false
    // Set while something else has the audio, like a phone call, if it should go on after that
    private var isInterrupted = false
    private var hasEnded = false
    // Only with the app in front, see handlePlayedToEnd()
    private var tellsWebPartAboutEnd = false
    // Set from the end until another book starts, if one should
    private(set) var isWaitingForNext = false
    internal var rateManager: AudioPlayerRateManager
    
    private var playerContext = 0
    private var playerItemContext = 0
    
    internal var playWhenReady: Bool
    private var initialPlaybackRate: Float
    
    internal var audioPlayer: AVQueuePlayer
    private var sessionId: String

    private var timeObserverToken: Any?
    private var sleepTimerObserverToken: Any?
    private var queueObserver:NSKeyValueObservation?
    private var queueItemStatusObserver:NSKeyValueObservation?
    
    private var isRebuildingQueue = false
    private var waitingObserver: NSKeyValueObservation?
    private var isWatchingStream = false
    private var isReplacingTracks = false
    private var lastReplacedAt = Date.distantPast
    private var lastLoaded: Double?
    private var isLoadingStalled = false
    private var hasLoggedNoConnection = false
    private var isOver = false // Closed, or reported as failed
    
    // Sleep timer values
    internal var sleepTimeChapterStopAt: Double?
    internal var sleepTimeChapterToken: Any?
    internal var sleepTimer: Timer?
    internal var sleepTimeRemaining: Double?
    internal var fadeOutTimer: Timer?
    
    internal var currentTrackIndex = 0
    private var allPlayerItems:[AVPlayerItem] = []
    
    // MARK: - Constructor
    init(sessionId: String, playWhenReady: Bool = false, playbackRate: Float = 1) {
        self.playWhenReady = playWhenReady
        self.initialPlaybackRate = playbackRate
        self.audioPlayer = AVQueuePlayer()
        self.audioPlayer.automaticallyWaitsToMinimizeStalling = true
        self.sessionId = sessionId
        self.status = .uninitialized
        
        if #available(iOS 16.0, *) {
            self.rateManager = DefaultedAudioPlayerRateManager(audioPlayer: self.audioPlayer, defaultRate: playbackRate)
        } else {
            self.rateManager = LegacyAudioPlayerRateManager(audioPlayer: self.audioPlayer, defaultRate: playbackRate)
        }
        
        super.init()
        
        self.rateManager.rateChangedCompletion = self.updateNowPlaying
        self.rateManager.defaultRateChangedCompletion = self.setupTimeObservers
        
        initAudioSession()
        setupRemoteTransportControls()
        
        let playbackSession = self.getPlaybackSession()
        guard let playbackSession = playbackSession else {
            AbsLogger.error(message:"Failed to fetch playback session. Player will not initialize")
            NotificationCenter.default.post(name: NSNotification.Name(PlayerEvents.failed.rawValue), object: nil)
            return
        }
        
        // Listen to player events
        self.setupAudioSessionNotifications()
        self.audioPlayer.addObserver(self, forKeyPath: #keyPath(AVPlayer.currentItem), options: .new, context: &playerContext)
        
        // Sessions freeze the effective (LAN-or-primary) address at creation time,
        // same as Android's PlaybackSession.serverAddress — mirrors DeviceManager.serverAddress.
        let address = playbackSession.serverAddress ?? Store.effectiveAddress
        self.allPlayerItems = playbackSession.audioTracks.compactMap { createPlayerItem(for: $0, of: playbackSession, address: address) }

        self.seekTarget = playbackSession.currentTime
        self.currentTrackIndex = getItemIndexForTime(time: playbackSession.currentTime)
        AbsLogger.info(message:"Starting track index \(self.currentTrackIndex) for start time \(playbackSession.currentTime)")
        
        let playerItems = self.allPlayerItems[self.currentTrackIndex..<self.allPlayerItems.count]
        AbsLogger.info(message:"Setting player items \(playerItems.count)")
        beginTranscode(playerItems.first, at: playbackSession.currentTime, of: playbackSession)

        for item in Array(playerItems) {
            self.audioPlayer.insert(item, after:self.audioPlayer.items().last)
        }

        setupTimeObservers()
        setupQueueObserver()
        setupQueueItemStatusObserver()
        setupWaitingObserver()

        AbsLogger.info(message:"Audioplayer ready")
    }
    
    deinit {
        self.queueObserver?.invalidate()
        self.queueItemStatusObserver?.invalidate()
        self.waitingObserver?.invalidate()
    }
    
    public func destroy() {
        self.isOver = true
        // Pause is not synchronous causing this error on below lines:
        // AVAudioSession_iOS.mm:1206  Deactivating an audio session that has running I/O. All I/O should be stopped or paused prior to deactivating the audio session
        // It is related to L79 `AVAudioSession.sharedInstance().setActive(false)`
        // Uses pauseAudioOnly(), not the full pause(): the sole caller of destroy(),
        // PlayerHandler.resetPlayer(firing:), already performs its own sync + history
        // event using a frozen pre-destroy snapshot, so a second full pause() here would
        // only fire a redundant, wasted sync.
        self.pauseAudioOnly(keepsAudioSession: self.isWaitingForNext)
        self.audioPlayer.replaceCurrentItem(with: nil)
        
        if !self.isWaitingForNext {
            do {
                try AVAudioSession.sharedInstance().setActive(false)
            } catch {
                AbsLogger.error(message: "Failed to set AVAudioSession inactive", error: error)
            }
        }
        
        self.removeAudioSessionNotifications()
        DispatchQueue.runOnMainQueue {
            UIApplication.shared.endReceivingRemoteControlEvents()
        }
        
        // Remove observers
        self.audioPlayer.removeObserver(self, forKeyPath: #keyPath(AVPlayer.currentItem), context: &playerContext)
        self.removeTimeObservers()
        
        NotificationCenter.default.post(name: NSNotification.Name(PlayerEvents.closed.rawValue), object: nil)
        
        // Remove timers
        self.removeSleepTimer()
    }
    
    public func isInitialized() -> Bool {
        return self.status != .uninitialized
    }
    
    public func getPlaybackSession() -> PlaybackSession? {
        return Database.shared.getPlaybackSession(id: self.sessionId)
    }
    
    private func getItemIndexForTime(time:Double) -> Int {
        guard let playbackSession = self.getPlaybackSession() else { return 0 }
        for index in 0..<self.allPlayerItems.count {
            let startOffset = playbackSession.audioTracks[index].startOffset ?? 0.0
            let duration = playbackSession.audioTracks[index].duration
            let trackEnd = startOffset + duration
            if (time < trackEnd.rounded(.down)) {
                return index
            } else if (index == self.allPlayerItems.count - 1)  {
                // Seeking past end of last item
                return index
            }
        }
        return 0
    }
    
    private func setupAudioSessionNotifications() {
        NotificationCenter.default.addObserver(self, selector: #selector(handleInteruption), name: AVAudioSession.interruptionNotification, object: AVAudioSession.sharedInstance())
        NotificationCenter.default.addObserver(self, selector: #selector(handleRouteChange), name: AVAudioSession.routeChangeNotification, object: AVAudioSession.sharedInstance())
        NotificationCenter.default.addObserver(self, selector: #selector(handlePlayedToEnd), name: AVPlayerItem.didPlayToEndTimeNotification, object: nil)
    }
    
    private func removeAudioSessionNotifications() {
        NotificationCenter.default.removeObserver(self, name: AVAudioSession.interruptionNotification, object: AVAudioSession.sharedInstance())
        NotificationCenter.default.removeObserver(self, name: AVAudioSession.routeChangeNotification, object: AVAudioSession.sharedInstance())
        NotificationCenter.default.removeObserver(self, name: AVPlayerItem.didPlayToEndTimeNotification, object: nil)
    }
    
    private func setupTimeObservers() {
        // Time observer should be configured on the main queue
        DispatchQueue.runOnMainQueue {
            self.removeTimeObservers()
            
            let timeScale = CMTimeScale(NSEC_PER_SEC)
            // Save the current time every 15 seconds
            var seconds = 15.0
            var time = CMTime(seconds: Double(seconds), preferredTimescale: timeScale)
            self.timeObserverToken = self.audioPlayer.addPeriodicTimeObserver(forInterval: time, queue: self.queue) { [weak self] time in
                guard let self = self else { return }
                // Also fires when playback starts, stops or jumps. pause() and seek() save on their own.
                guard self.isPlaying(), let listeningSince = self.audibleSince else { return }
                self.noteStreamUse()
                self.checkStream()
                guard let session = self.getPlaybackSession(), let currentTime = self.getCurrentTime() else { return }

                // Like in MediaProgressSyncer.kt the first save comes 15 seconds after Play. Saving the start position
                // right away would replace the server's before the app has compared the two and asked which one to use.
                guard Date().timeIntervalSince(listeningSince) >= 15 else {
                    try? session.update { session.currentTime = currentTime }
                    return
                }

                guard let savedSession = PlayerProgress.shared.save(session, currentTime: currentTime, listeningSince: listeningSince) else { return }
                Task {
                    let syncResult = await PlayerProgress.shared.send(savedSession, rateLimit: true)

                    // Matches MediaProgressSyncer.kt's listening-timer tick, which fires a
                    // "Save" history event on every 15s sync while actually playing
                    MediaEventManager.saveEvent(savedSession, syncResult: syncResult)
                }
            }
            // Update the sleep timer every second
            seconds = 1.0
            time = CMTime(seconds: Double(seconds), preferredTimescale: timeScale)
            self.sleepTimerObserverToken = self.audioPlayer.addPeriodicTimeObserver(forInterval: time, queue: self.queue) { [weak self] time in
                guard let self = self else { return }
                if self.isSleepTimerSet() {
                    // Update the UI
                    NotificationCenter.default.post(name: NSNotification.Name(PlayerEvents.sleepSet.rawValue), object: nil)
                }
                // Update the now playing and chapter info
                self.updateNowPlaying()
            }
        }
    }
    
    private func removeTimeObservers() {
        if let timeObserverToken = timeObserverToken {
            self.audioPlayer.removeTimeObserver(timeObserverToken)
            self.timeObserverToken = nil
        }
        if let sleepTimerObserverToken = sleepTimerObserverToken {
            self.audioPlayer.removeTimeObserver(sleepTimerObserverToken)
            self.sleepTimerObserverToken = nil
        }
    }
    
    private func setupQueueObserver() {
        self.queueObserver = self.audioPlayer.observe(\.currentItem, options: [.new]) { [weak self] _,_ in
            guard let self = self else { return }
            let prevTrackIndex = self.currentTrackIndex
            self.audioPlayer.currentItem.map { item in
                self.currentTrackIndex = self.allPlayerItems.firstIndex(of:item) ?? 0
                if (self.currentTrackIndex != prevTrackIndex) {
                    AbsLogger.info(message:"New Current track index \(self.currentTrackIndex)")
                    // The player skips a track that failed to load, and says nothing about it
                    if !self.isRebuildingQueue { self.setupQueueItemStatusObserver() }
                }
            }
        }
    }
    
    private func setupQueueItemStatusObserver() {
        AbsLogger.info(message:"queueStatusObserver: Setting up")

        // Listen for player item updates
        self.queueItemStatusObserver?.invalidate()
        self.queueItemStatusObserver = self.audioPlayer.currentItem?.observe(\.status, options: [.new, .old], changeHandler: { [weak self] playerItem, change in
            self?.handleQueueItemStatus(playerItem: playerItem)
        })
        
        // Ensure we didn't miss a player item update during initialization
        if let playerItem = self.audioPlayer.currentItem {
            self.handleQueueItemStatus(playerItem: playerItem)
        }
    }
    
    private func handleQueueItemStatus(playerItem: AVPlayerItem) {
        AbsLogger.info(message:"queueStatusObserver: Current item status changed")
        guard let playbackSession = self.getPlaybackSession() else {
            NotificationCenter.default.post(name: NSNotification.Name(PlayerEvents.failed.rawValue), object: nil)
            return
        }
        if (playerItem.status == .readyToPlay) {
            AbsLogger.info(message:"queueStatusObserver: Current Item Ready to play. PlayWhenReady: \(self.playWhenReady)")
            
            // Seek the player before initializing, so a currentTime of 0 does not appear in MediaProgress / session
            let firstReady = self.status == .uninitialized
            if firstReady && !self.playWhenReady {
                // Seek is async, and if we call this when also pressing play, we will get weird jumps in the scrub bar depending on timing
                // Seeking to the correct position happens during play()
                self.seek(playbackSession.currentTime, from: "queueItemStatusObserver")
            }
            
            // Start the player, if requested
            if self.playWhenReady {
                self.playWhenReady = false
                self.play(allowSeekBack: false, isInitializing: true)
            } else if firstReady {
                // Mark the player as ready. Not after a seek to another track, that one can be playing already
                self.status = .paused
            }
        } else if (playerItem.status == .failed) {
            AbsLogger.error(message:"queueStatusObserver: FAILED \(playerItem.error?.localizedDescription ?? "")")
            if self.canLoadAgain(playerItem, of: playbackSession) {
                // This is where to go on. The player is about to skip this track, and then it doesn't know anymore.
                if self.seekTarget == nil { self.seekTarget = self.getCurrentTime() }
                self.watchStream()
                return
            }
            self.reportFailure()
        }
    }

    private func reportFailure() {
        self.isOver = true
        NotificationCenter.default.post(name: NSNotification.Name(PlayerEvents.failed.rawValue), object: nil)

        // Mirrors PlayerListener.kt's onPlayerError: a CF challenge redirect during a media
        // request surfaces here as a generic AVPlayerItem failure, not a distinguishable
        // error code, so test the session instead of assuming the failure is CF-related.
        AbsCfZeroTrust.checkSessionAndNotify()
    }
    
    // MARK: - Keeping a stream going

    // AVPlayer gives no error when the address of a stream stops answering. It plays what it has loaded, at home often half an
    // hour, then it waits and keeps asking that same address. A next track that failed to load is skipped, also without a word.
    // So look after the stream, and replace the tracks that won't come anymore while there is still something left to play.
    // This is how a stream that was started at home moves from the LAN to the primary address. Android does that when its
    // player gives an error, see handlePlayerPlaybackError in PlayerNotificationService.kt.

    private static let secondsLeftToReplaceTracks = 90.0

    private func setupWaitingObserver() {
        self.waitingObserver = self.audioPlayer.observe(\.timeControlStatus) { [weak self] player, _ in
            if player.timeControlStatus == .waitingToPlayAtSpecifiedRate {
                self?.watchStream()
            } else if player.timeControlStatus == .playing {
                DispatchQueue.main.async {
                    guard let self = self, self.silentSince != nil else { return }
                    self.listeningSince = self.audibleSince
                    self.silentSince = nil
                }
            } else if player.timeControlStatus == .paused {
                self?.followSystemPause()
            }
        }
    }

    /// iOS can stop the sound without a word, or not let it start during a phone call. Then it is paused for the app too,
    /// otherwise the time would count as listening and the next Play would be taken for a Pause.
    private func followSystemPause() {
        // A change of tracks looks the same, but only for a moment
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak self] in
            guard let self = self, self.isPlaying(), self.audioPlayer.timeControlStatus == .paused, self.audioPlayer.currentItem?.status == .readyToPlay else { return }
            AbsLogger.info(message: "PAUSE: The system has stopped playback")
            self.pause()
        }
    }

    /// The session, if it is streamed from the connected server. Only of that one the addresses are known.
    private func getStreamingSession() -> PlaybackSession? {
        guard let session = self.getPlaybackSession(), !session.isLocal, session.serverConnectionConfigId == Store.serverConfig?.id else { return nil }
        return session
    }

    /// True if this track comes from an address that is no longer in use: the LAN address, away from home. Or if it still uses
    /// a login at Cloudflare that was renewed. Android's player reads the headers again for every request.
    private func isLeftBehind(_ playerItem: AVPlayerItem) -> Bool {
        guard let url = (playerItem.asset as? AVURLAsset)?.url, !url.isFileURL else { return false }
        if EndpointResolver.shared.isLeftBehind(Store.serverConfig, url: url.absoluteString) { return true }
        guard let cookie = (playerItem as? StreamItem)?.cookie else { return false }
        return cookie != Store.customHeaders?["Cookie"]
    }

    /// Streaming counts for the icons in the top bar like every other native request, as long as there is more to load
    private func noteStreamUse() {
        guard let playerItem = self.audioPlayer.currentItem, let url = (playerItem.asset as? AVURLAsset)?.url, !url.isFileURL else { return }
        if !self.loadedAhead(playerItem, from: playerItem.currentTime().seconds).isComplete {
            EndpointResolver.shared.noteUse(Store.serverConfig, url: url.absoluteString)
        }
    }

    /// How many seconds of this track are loaded from `time` on, and if that is the rest of it
    private func loadedAhead(_ playerItem: AVPlayerItem, from time: Double) -> (seconds: Double, isComplete: Bool) {
        let ranges = playerItem.loadedTimeRanges.map { $0.timeRangeValue }
        guard let end = ranges.first(where: { $0.start.seconds <= time + 1 && $0.end.seconds >= time })?.end.seconds else { return (0, false) }
        return (end - time, playerItem.duration.isNumeric && end >= playerItem.duration.seconds - 1)
    }

    /// True if the current track can't play from `time` until it is replaced
    private func needsReplacement(toPlayFrom time: Double) -> Bool {
        guard let session = self.getStreamingSession() else { return false }
        let track = self.currentTrackIndex
        if self.allPlayerItems[track].status == .failed { return true }
        guard let playerItem = self.audioPlayer.currentItem, self.isLeftBehind(playerItem) else { return false }
        return self.loadedAhead(playerItem, from: time - (session.audioTracks[track].startOffset ?? 0.0)).seconds < 1
    }

    private enum LoadFailure {
        case noReply    // no connection, or a server that has trouble itself. The same track can be asked again later.
        case refused    // whoever answers there doesn't have it: the session is gone, a login has expired, or it's another server
        case unplayable // the file itself, that needs a transcode
    }

    private static func reason(for error: Error?) -> LoadFailure {
        guard let error = error as NSError? else { return .unplayable }
        switch (error.domain, error.code) {
        case (NSURLErrorDomain, NSURLErrorFileDoesNotExist), (NSURLErrorDomain, NSURLErrorNoPermissionsToReadFile), (NSURLErrorDomain, NSURLErrorUserAuthenticationRequired):
            return .refused // 404, 403 and 401
        case (NSURLErrorDomain, _):
            return .noReply
        case (AVFoundationErrorDomain, AVError.serverIncorrectlyConfigured.rawValue):
            return .refused // a web page
        default:
            return .unplayable
        }
    }

    /// True if this failed track can still come, from the address it came from or from the other one
    private func canLoadAgain(_ playerItem: AVPlayerItem, of session: PlaybackSession) -> Bool {
        guard self.getStreamingSession() != nil else { return false }
        let isFromLan = session.serverAddress != Store.serverConfig?.address
        switch Self.reason(for: playerItem.error) {
        case .noReply:
            // Not if it never started from the primary address: then there is nothing to wait for
            return isFromLan || self.isInitialized()
        case .refused:
            // On the LAN address that is reason enough to go to the primary one, like on Android
            if isFromLan { EndpointResolver.shared.markUnhealthyAndFallback(Store.serverConfig) }
            return isFromLan || self.isLeftBehind(playerItem)
        case .unplayable:
            return false
        }
    }

    /// True if it should play or get ready, but has nothing to do that with
    private var isStuck: Bool {
        guard !self.isOver, self.getStreamingSession() != nil else { return false }
        if self.isPlaying() && self.audioPlayer.timeControlStatus == .waitingToPlayAtSpecifiedRate { return true }
        if self.isStarting || (self.isInitialized() && self.playWhenReady) { return true }
        let hasTrack = self.audioPlayer.currentItem.map { $0.status != .failed } ?? false
        return !hasTrack && (self.isPlaying() || !self.isInitialized())
    }

    /// Looks after a stream that is stuck, until it goes on
    private func watchStream() {
        DispatchQueue.main.async { [weak self] in
            guard let self = self, !self.isWatchingStream, self.isStuck else { return }
            self.isWatchingStream = true

            // In the background the app can be suspended as soon as it is silent
            var backgroundTask = UIBackgroundTaskIdentifier.invalid
            let endBackgroundTask = {
                guard backgroundTask != .invalid else { return }
                UIApplication.shared.endBackgroundTask(backgroundTask)
                backgroundTask = .invalid
            }
            backgroundTask = UIApplication.shared.beginBackgroundTask(withName: "ABS:watchStream", expirationHandler: endBackgroundTask)

            self.checkStream()
            // Most of the time it is just loading, right after Play or a jump
            self.checkStuckStream(after: 2, whenDone: endBackgroundTask)
        }
    }

    private func checkStuckStream(after delay: TimeInterval, whenDone: @escaping () -> Void) {
        DispatchQueue.main.asyncAfter(deadline: .now() + delay) { [weak self] in
            guard let self = self, self.isStuck else {
                self?.isWatchingStream = false
                self?.lastLoaded = nil
                self?.isLoadingStalled = false
                self?.hasLoggedNoConnection = false
                whenDone()
                return
            }
            if self.isPlaying() && self.silentSince == nil { self.silentSince = Date() - delay }
            // When nothing came in, the player waits up to 30 seconds before it asks again. A new request doesn't, but
            // give that some time too.
            let loaded = self.audioPlayer.currentItem?.loadedTimeRanges.last?.timeRangeValue.end.seconds ?? 0
            self.isLoadingStalled = self.lastLoaded == loaded && Date().timeIntervalSince(self.lastReplacedAt) > 15
            self.lastLoaded = loaded
            // The LAN may be gone without a network change
            EndpointResolver.shared.resolve(force: true) { [weak self] in self?.checkStream() }
            self.checkStuckStream(after: 5, whenDone: whenDone)
        }
    }

    /// The first track that has to be replaced to go on, nil if nothing has to be done yet
    private func firstTrackToReplace() -> Int? {
        guard let session = self.getStreamingSession(), let currentTime = self.getCurrentTime() else { return nil }
        let isStuck = self.isStuck
        guard let playerItem = self.audioPlayer.currentItem, playerItem.status != .failed else {
            return isStuck ? self.getItemIndexForTime(time: currentTime) : nil
        }

        let track = self.currentTrackIndex
        let loaded = self.loadedAhead(playerItem, from: currentTime - (session.audioTracks[track].startOffset ?? 0.0))
        guard isStuck || loaded.seconds < Self.secondsLeftToReplaceTracks else { return nil }
        if !loaded.isComplete && self.isLeftBehind(playerItem) { return track }
        // Not a transcode, the server can need that long to make it
        if isStuck && self.isLoadingStalled && session.playMethod == PlayMethod.directplay.rawValue { return track }

        // This one can play to its end. The tracks after it all come from the same address, so the last one tells which.
        let nextTracks = self.allPlayerItems[(track + 1)...]
        guard let lastTrack = nextTracks.last, self.isLeftBehind(lastTrack) || nextTracks.contains(where: { $0.status == .failed }) else { return nil }
        return track + 1
    }

    /// Replaces tracks if that is needed to go on. While it plays, the timer asks for this every 15 seconds.
    private func checkStream() {
        DispatchQueue.main.async { [weak self] in
            guard let self = self, !self.isReplacingTracks else { return }

            // Play was waiting for a track that turns out to be there after all, for example because the LAN is back
            if self.isInitialized(), self.playWhenReady, let currentTime = self.getCurrentTime(), !self.needsReplacement(toPlayFrom: currentTime) {
                self.playWhenReady = false
                self.play()
                return
            }

            guard let track = self.firstTrackToReplace(), let session = self.getStreamingSession() else { return }
            let address = Store.effectiveAddress
            guard let newTrack = self.createPlayerItem(for: session.audioTracks[track], of: session, address: address) else { return }

            // Load the new track first, while the old one plays on. That also shows if this address works.
            self.isReplacingTracks = true
            let asset = newTrack.asset
            Task { @MainActor [weak self] in
                var isTooSlow = false
                let timeout = DispatchWorkItem {
                    isTooSlow = true
                    asset.cancelLoading()
                }
                DispatchQueue.main.asyncAfter(deadline: .now() + 10, execute: timeout)
                let result = await Task { try await asset.load(.isPlayable) }.result
                timeout.cancel()

                guard let self = self else { return }
                self.isReplacingTracks = false
                switch result {
                case .success(true):
                    self.replaceTracks(startingWith: newTrack, at: track, address: address)
                case .failure(let error) where isTooSlow || Self.reason(for: error) == .noReply:
                    if !self.hasLoggedNoConnection { AbsLogger.info(message: "STREAM: No connection for track \(track), trying again until there is") }
                    self.hasLoggedNoConnection = true
                default:
                    // Asking again won't help
                    AbsLogger.error(message: "STREAM: Track \(track) can't be played")
                    if self.isStuck { self.reportFailure() }
                }
            }
        }
    }

    private func replaceTracks(startingWith newTrack: AVPlayerItem, at newTrackIndex: Int, address: String) {
        // The player went on while the new track was loading
        guard let track = self.firstTrackToReplace(), let session = self.getStreamingSession() else { return }
        let playerItems = session.audioTracks.enumerated().compactMap { index, audioTrack in
            index == newTrackIndex ? newTrack : self.createPlayerItem(for: audioTrack, of: session, address: address)
        }
        guard playerItems.count == self.allPlayerItems.count else { return }
        AbsLogger.info(message: "STREAM: Going on from track \(track) on the \(address == Store.serverConfig?.address ? "primary" : "LAN") address")
        let currentTime = self.getCurrentTime() ?? session.currentTime
        self.lastReplacedAt = Date()
        self.isLoadingStalled = false
        self.hasLoggedNoConnection = false
        let playsOn = track > self.currentTrackIndex && self.audioPlayer.currentItem?.status == .readyToPlay
        let currentItem = playsOn ? self.audioPlayer.currentItem : nil
        try? session.update { session.serverAddress = address }

        self.isRebuildingQueue = true
        for playerItem in self.audioPlayer.items() where playerItem !== currentItem { self.audioPlayer.remove(playerItem) }
        self.allPlayerItems = playerItems
        if let currentItem = currentItem { self.allPlayerItems[self.currentTrackIndex] = currentItem }
        self.beginTranscode(self.allPlayerItems[track], at: currentTime, of: session)
        for playerItem in self.allPlayerItems[track...] { self.audioPlayer.insert(playerItem, after: nil) }
        self.isRebuildingQueue = false
        if playsOn { return }

        self.currentTrackIndex = track
        if self.isStarting {
            self.isStarting = false
            self.playWhenReady = true
        }
        // One that has yet to start does that when the track is ready
        if self.isInitialized() && !self.playWhenReady {
            self.seek(currentTime, from: "watchStream")
            if self.isPlaying() {
                self.audioPlayer.play()
                self.rateManager.handlePlayEvent()
            }
        }
        self.setupQueueItemStatusObserver()
    }

    // MARK: - Methods
    public func play(allowSeekBack: Bool = false, isInitializing: Bool = false) {
        self.isInterrupted = false
        guard self.isInitialized() || isInitializing else {
            // Still loading, it starts when it is ready
            self.playWhenReady = true
            return
        }
        // Already playing. Going on from the last save would jump back up to 15 seconds.
        guard !self.isPlaying() || self.audioPlayer.rate == 0 else { return }
        // At the end there is nothing to play until the user jumps back
        guard !self.hasEnded else { return }
        guard let session = self.getPlaybackSession() else {
            NotificationCenter.default.post(name: NSNotification.Name(PlayerEvents.failed.rawValue), object: nil)
            return
        }
        
        // Determine where we are starting playback
        let currentTime = allowSeekBack ? PlayerTimeUtils.calcSeekBackTime(currentTime: session.currentTime, lastPlayedMs: session.updatedAt) : session.currentTime

        // Otherwise the seek below would wait for an address that is gone. It plays when the track is replaced, see checkStream().
        if self.isInitialized(), !self.isPlaying(), self.needsReplacement(toPlayFrom: currentTime) {
            try? session.update { session.currentTime = currentTime }
            self.seekTarget = currentTime
            self.playWhenReady = true
            self.watchStream()
            return
        }

        // Matches MediaProgressSyncer.kt's play(): fires unconditionally on every call,
        // including the very first play of a new session.
        MediaEventManager.playEvent(session)

        // Not saved yet, see setupTimeObservers()
        try? session.update { session.currentTime = currentTime }

        // Start playback, with a seek, for as smooth a scrub bar start as possible
        let currentTrackStartOffset = session.audioTracks[self.currentTrackIndex].startOffset ?? 0.0
        let seekTime = currentTime - currentTrackStartOffset
        self.seekTarget = currentTime
        self.isStarting = true
        
        DispatchQueue.runOnMainQueue {
            self.audioPlayer.seek(to: CMTime(seconds: seekTime, preferredTimescale: 1000), toleranceBefore: .zero, toleranceAfter: .zero) { [weak self] completed in
                if self?.seekTarget == currentTime { self?.seekTarget = nil }
                guard completed else { return }
                self?.resumePlayback()
            }
        }
        self.watchStream()
    }
    
    /// The player is where it should start from
    private func resumePlayback() {
        guard self.isStarting else { return }
        AbsLogger.info(message:"PLAY: Resuming playback")
        
        self.markAudioSessionAs(active: true)
        DispatchQueue.runOnMainQueue {
            guard self.isStarting else { return }
            self.isStarting = false
            self.audioPlayer.play()
            self.rateManager.handlePlayEvent()
            self.status = .playing
            if self.listeningSince == nil { self.listeningSince = Date() }
        }
        self.followSystemPause()

        // Update the progress
        self.updateNowPlaying()
        
        // Handle a chapter sleep timer that may now be invalid
        self.handleTrackChangeForChapterSleepTimer()
    }
    
    /// Physically pauses playback (AVPlayer, audio session, status, Now Playing info)
    /// without the sync-and-record-a-history-event flow pause() also does. Used by
    /// PlayerHandler.stopPlayback(), which needs audio to stop immediately but performs
    /// its own sync + Stop event separately — see stopPlayback()'s comment for why.
    /// - Parameter keepsAudioSession: While something else has the audio, iOS only says when that is over if the session stays
    func pauseAudioOnly(keepsAudioSession: Bool = false) {
        self.isStarting = false
        guard self.isInitialized() else { return }
        DispatchQueue.runOnMainQueue {
            // First, so that the timer sees it when it fires because of the pause
            self.status = .paused
            self.listeningSince = nil
            self.silentSince = nil
            self.audioPlayer.pause()
        }
        if !keepsAudioSession { self.markAudioSessionAs(active: false) }
        updateNowPlaying()
    }

    /// Since when there is listening to save. Nil while paused: that was saved at the pause, and saving it again would date
    /// an old position as new and replace one from another device. Like in MediaProgressSyncer.kt also nil in the first second.
    var unsavedListeningSince: Date? {
        guard self.isPlaying(), let listeningSince = self.audibleSince, Date().timeIntervalSince(listeningSince) >= 1 else { return nil }
        return listeningSince
    }

    /// listeningSince, moved forward so that what isn't saved yet is only the time until it fell silent
    private var audibleSince: Date? {
        guard let listeningSince = self.listeningSince, let silentSince = self.silentSince else { return self.listeningSince }
        let lastSave = Date(timeIntervalSince1970: (self.getPlaybackSession()?.updatedAt ?? 0) / 1000)
        return Date() - max(0, silentSince.timeIntervalSince(max(listeningSince, lastSave)))
    }

    /// For a pause or stop. Without new listening the session is returned as it was saved before.
    func savePosition(listeningSince: Date?) -> PlaybackSession? {
        guard let session = self.getPlaybackSession() else { return nil }
        guard let listeningSince = listeningSince, let currentTime = self.getCurrentTime() else { return session.freeze() }
        return PlayerProgress.shared.save(session, currentTime: currentTime, listeningSince: listeningSince)
    }

    public func pause(keepsAudioSession: Bool = false) {
        // Also while it is loading: then it doesn't start. When it was just seeking for that, it is ready to be played later.
        if self.isStarting && !self.isInitialized() { self.status = .paused }
        self.playWhenReady = false
        self.isStarting = false
        self.isInterrupted = false
        guard self.isInitialized() else { return }

        // Both are reset by pauseAudioOnly()
        let wasPlaying = self.isPlaying()
        let listeningSince = self.unsavedListeningSince

        AbsLogger.info(message:"PAUSE: Pausing playback")
        self.pauseAudioOnly(keepsAudioSession: keepsAudioSession)
        guard wasPlaying else { return }

        // Matches MediaProgressSyncer.kt's pause(): syncs first, then fires "Pause" carrying
        // whatever sync result came back — without anything to sync it still fires the event,
        // just with a nil syncResult, same as Android's else-branch. The event uses the saved
        // (frozen) session, because send() can already have removed the live one.
        let session = self.savePosition(listeningSince: listeningSince)
        Task {
            let syncResult = await PlayerProgress.shared.send(session, rateLimit: false)
            if let session = session {
                MediaEventManager.pauseEvent(session, syncResult: syncResult)
            }
        }
    }

    public func startFadeOut() {
        guard self.isInitialized() else { return }
        // Already fading — avoid stacking a second overlapping fade timer if
        // decrementSleepTimerIfRunning's <= 60 check fires again on a later tick.
        guard self.fadeOutTimer == nil else { return }
        guard let currentTime = self.getCurrentTime() else { return }
        AbsLogger.info(message:"fadeOut: Fading out playback")

        // Define fade parameters.
        let fadeDuration: Float = 60.0  // total fade duration in seconds
        let interval: Float = 1.0      // timer interval in seconds

        // Get the current volume.
        let initialVolume = self.audioPlayer.volume
        let targetVolume: Float = 0.0
        
        // If the current volume is already at or below zero, just pause.
        if initialVolume <= targetVolume {
            self.pause()
            return
        }
        
        // Calculate the volume change per timer tick.
        // (targetVolume - initialVolume) is negative since target < initial.
        let step = (targetVolume - initialVolume) * interval / fadeDuration
        
        // Schedule a timer on the main queue to adjust the volume. Stored on self.fadeOutTimer
        // so removeSleepTimer() (cancel / extend / shorten the sleep timer) can invalidate it —
        // previously this was a local variable with no way to cancel it once started.
        DispatchQueue.runOnMainQueue { [weak self] in
            self?.fadeOutTimer = Timer.scheduledTimer(withTimeInterval: TimeInterval(interval), repeats: true) { t in
                guard let self = self else {
                    t.invalidate()
                    return
                }

                // Calculate the new volume.
                let newVolume = self.audioPlayer.volume + step

                // Check if the next step would go below zero.
                if newVolume > targetVolume {
                    self.audioPlayer.volume = newVolume
                } else {
                    // Ensure volume is exactly zero and end fade.
                    self.audioPlayer.volume = targetVolume
                    t.invalidate()
                    self.fadeOutTimer = nil
                    AbsLogger.info(message:"Fadeout: Fade complete, pausing playback")
                    self.pause()
                    self.audioPlayer.volume = initialVolume
                    self.seek(currentTime, from: "fadeOut")
                }
            }
        }
    }

    public func seek(_ to: Double, from: String) {
        AbsLogger.info(message:"SEEK: Seek to \(to) from \(from)")

        guard let playbackSession = self.getPlaybackSession() else { return }
        let to = min(max(to, 0), playbackSession.totalDuration)

        self.hasEnded = false
        self.isWaitingForNext = false
        self.seekTarget = to
        // play() starts from here, even when it is called before the player has finished seeking
        try? playbackSession.update {
            playbackSession.currentTime = to
        }

        // Matches MediaProgressSyncer.kt's seekEvent, fired from PlayerListener.kt's
        // onPositionDiscontinuity(DISCONTINUITY_REASON_SEEK) — a real seek the user or a
        // remote command asked for, not an internal position-alignment seek this class does
        // on its own (e.g. queueItemStatusObserver's pre-play seek, or fadeOut's rewind).
        if from == "handler" || from == "remote" {
            MediaEventManager.seekEvent(playbackSession)
        }

        let indexOfSeek = getItemIndexForTime(time: to)
        AbsLogger.info(message:"SEEK: Seek to index \(indexOfSeek) | Current index \(self.currentTrackIndex)")

        // Right after Play: another track starts when it is ready, the current one when this seek is done
        if self.isStarting && (self.audioPlayer.currentItem == nil || self.currentTrackIndex != indexOfSeek) {
            self.isStarting = false
            self.playWhenReady = true
        }

        // The timer only saves while playing
        if !self.isPlaying() && from != "queueItemStatusObserver" && from != "watchStream" {
            let savedSession = PlayerProgress.shared.save(playbackSession, currentTime: to, listeningSince: nil)
            Task { await PlayerProgress.shared.send(savedSession, rateLimit: true) }
        }
        
        if self.audioPlayer.currentItem == nil {
          self.currentTrackIndex = indexOfSeek
          
          let playerItems = self.allPlayerItems[indexOfSeek..<self.allPlayerItems.count]
          
          DispatchQueue.runOnMainQueue {
              // Let observers know we're rebuilding the queue
              // prevents race conditions on stopping sessions if queue is empty.
              self.isRebuildingQueue = true
              self.audioPlayer.removeAllItems()
              for item in Array(playerItems) {
                  self.audioPlayer.insert(item, after:self.audioPlayer.items().last)
              }
              self.isRebuildingQueue = false
          }

          seekInCurrentTrack(to: to, playbackSession: playbackSession)
          setupQueueItemStatusObserver()
          return
        }
        
        // Reconstruct queue if seeking to a different track
        if (self.currentTrackIndex != indexOfSeek) {
            // When we seek to a different track, we need to make sure to seek the old track to 0
            // or we will get jumps to the old position when fading over into a new track
            self.audioPlayer.seek(to: CMTime(seconds: 0, preferredTimescale: 1000))

            self.currentTrackIndex = indexOfSeek
            
            let playerItems = self.allPlayerItems[indexOfSeek..<self.allPlayerItems.count]
            
            DispatchQueue.runOnMainQueue {
                // Let observers know we're rebuilding the queue
                // prevents race conditions on stopping sessions if queue is empty.
                self.isRebuildingQueue = true
                self.audioPlayer.removeAllItems()
                for item in Array(playerItems) {
                    self.audioPlayer.insert(item, after:self.audioPlayer.items().last)
                }
                self.isRebuildingQueue = false
            }

            seekInCurrentTrack(to: to, playbackSession: playbackSession)

            setupQueueItemStatusObserver()
        } else {
            seekInCurrentTrack(to: to, playbackSession: playbackSession)
        }

        // Only for use in here where we handle track selection
        func seekInCurrentTrack(to: Double, playbackSession: PlaybackSession) {
            let currentTrack = playbackSession.audioTracks[self.currentTrackIndex]
            let ctso = currentTrack.startOffset ?? 0.0
            let trackEnd = ctso + currentTrack.duration
            AbsLogger.info(message:"SEEK: Seeking in current item \(to) (track START = \(ctso) END = \(trackEnd))")

            let boundedTime = min(max(to, ctso), trackEnd)
            let seekTime = boundedTime - ctso

            DispatchQueue.runOnMainQueue {
                self.audioPlayer.seek(to: CMTime(seconds: seekTime, preferredTimescale: 1000)) { [weak self] completed in
                    AbsLogger.info(message:"SEEK: Completion handler called")
                    // Not when a newer seek has replaced this one
                    if self?.seekTarget == to { self?.seekTarget = nil }
                    guard completed else {
                        AbsLogger.info(message:"SEEK: WARNING: seeking not completed (to \(seekTime)")
                        return
                    }
                    guard let self = self else { return }
                    
                    self.resumePlayback()
                    self.updateNowPlaying()
                }
            }
        }
    }
    
    public func setPlaybackRate(_ rate: Float) {
        self.rateManager.setPlaybackRate(rate)
    }
    
    public func setChapterTrack() {
        self.updateNowPlaying()
    }

    public func getCurrentTime() -> Double? {
        guard let playbackSession = self.getPlaybackSession() else { return nil }
        if let seekTarget = self.seekTarget { return seekTarget }
        let audioTrack = playbackSession.audioTracks[currentTrackIndex]
        let startOffset = audioTrack.startOffset ?? 0.0
      
        // if the currentTrackTime isNan, then fall back on session.
        let currentTrackTime = self.audioPlayer.currentTime().seconds
        if currentTrackTime.isNaN {
          return playbackSession.currentTime
        }
        return startOffset + currentTrackTime
    }

    public func getPlayMethod() -> Int? {
        guard let playbackSession = self.getPlaybackSession() else { return nil }
        return playbackSession.playMethod
    }
    
    public func getPlaybackSessionId() -> String {
        return self.sessionId
    }
    
    public func getDuration() -> Double? {
        guard let playbackSession = self.getPlaybackSession() else { return nil }
        return playbackSession.duration
    }
    
    public func isPlaying() -> Bool {
        return self.status == .playing
    }

    /// Also true while it is loading or seeking after Play
    var isPlayingOrStarting: Bool {
        return self.isPlaying() || self.isStarting || self.playWhenReady
    }
    
    public func getPlayerState() -> PlayerState {
        switch status {
        case .uninitialized:
            return PlayerState.buffering
        case .paused, .playing:
            return self.hasEnded && self.tellsWebPartAboutEnd ? PlayerState.ended : PlayerState.ready
        }
    }

    // MARK: - Private

    // Mirrors HostFilteredHttpDataSource.kt's serverHost check: only inject customHeaders
    // (CF cookies, service tokens) when the request host actually matches the server's
    // PRIMARY (CF-fronted) address host. A LAN address bypasses Cloudflare entirely — there's
    // no CF in that path — so cookies aren't needed there either, matching Android's own
    // serverHost derivation from config.address (not the LAN-resolved effective address).
    // KNOWN GAP vs Android: this only gates the *initial* manifest/file request. Android's
    // HostFilteredHttpDataSource re-checks the host on every individual request the player
    // makes, including HLS segment requests that can point to a different host (e.g. an
    // external CDN). AVFoundation has no equivalent per-request hook without a custom
    // AVAssetResourceLoaderDelegate, which is NOT implemented here — if an HLS manifest ever
    // references segments on a different host than the manifest itself, those segment
    // requests would still receive these headers via AVFoundation's default propagation
    // behavior. Flagged for on-device verification / follow-up.
    /// See Store.requestTargetIsPrimaryServer for why this must be an exact origin
    /// match (scheme + host + port), not a host-equality-or-subdomain-suffix check.
    private func requestHostMatchesServer(_ urlString: String) -> Bool {
        Store.requestTargetIsPrimaryServer(urlString)
    }

    /// The server makes a transcode from the position where it is needed. Without this the player asks for the very beginning
    /// first, and the server starts over there.
    private func beginTranscode(_ playerItem: AVPlayerItem?, at time: Double, of playbackSession: PlaybackSession) {
        guard playbackSession.playMethod == PlayMethod.transcode.rawValue else { return }
        playerItem?.seek(to: CMTime(seconds: time, preferredTimescale: 1000), completionHandler: nil)
    }

    private func createPlayerItem(for track: AudioTrack, of playbackSession: PlaybackSession, address: String) -> AVPlayerItem? {
        // TODO: All of this to get the ino of the file on the server. Future server release will include the ino with the session tracks
        var audioFileIno = ""
        let trackPath = track.metadata?.path ?? ""
        if (!playbackSession.isLocal && playbackSession.episodeId != nil) {
            let episodes = playbackSession.libraryItem?.media?.episodes ?? List<PodcastEpisode>()
            let matchingEpisode:PodcastEpisode? = episodes.first(where: { $0.audioFile?.metadata?.path == trackPath })
            audioFileIno = matchingEpisode?.audioFile?.ino ?? ""
        } else if (!playbackSession.isLocal) {
            let audioFiles = playbackSession.libraryItem?.media?.audioFiles ?? List<AudioFile>()
            let matchingAudioFile = audioFiles.first(where: { $0.metadata?.path == trackPath })
            audioFileIno = matchingAudioFile?.ino ?? ""
        }

        guard let playerAsset = createAsset(itemId: playbackSession.libraryItemId!, track: track, ino: audioFileIno, address: address) else { return nil }
        let playerItem = StreamItem(asset: playerAsset)
        if requestHostMatchesServer(address) { playerItem.cookie = Store.customHeaders?["Cookie"] }
        if (playbackSession.playMethod == PlayMethod.transcode.rawValue) {
            playerItem.preferredForwardBufferDuration = 50
        }
        return playerItem
    }

    private func createAsset(itemId:String, track:AudioTrack, ino:String, address: String) -> AVAsset? {
        guard let playbackSession = self.getPlaybackSession() else { return nil }
        // The app checks this setting when a book is opened, but one that was started at home can go on on the road
        var options: [String: Any] = [AVURLAssetAllowsCellularAccessKey: Database.shared.getDeviceSettings().streamingUsingCellular != "NEVER"]

        if (playbackSession.playMethod == PlayMethod.directplay.rawValue) {
            // As of v2.22.0 tracks use a different endpoint
            // See: https://github.com/advplyr/audiobookshelf/pull/4263
            let contentUrl: String
            if Store.isServerVersionGreaterThanOrEqualTo("2.22.0") {
                contentUrl = "\(address)/public/session/\(playbackSession.id)/track/\(track.index ?? 1)"
            } else {
                contentUrl = "\(address)/api/items/\(itemId)/file/\(ino)?token=\(Store.serverConfig!.token)"
            }
            let url = URL(string: contentUrl)!
            // When CF cookies are active use header-based auth so CF sees the Cookie header —
            // but only when this request is actually going to the CF-fronted server host.
            if let customHeaders = Store.customHeaders, !customHeaders.isEmpty, requestHostMatchesServer(contentUrl) {
                var headers: [String: String] = ["Authorization": "Bearer \(Store.serverConfig!.token)"]
                for (key, value) in customHeaders { headers[key] = value }
                options["AVURLAssetHTTPHeaderFieldsKey"] = headers
            }
            return AVURLAsset(url: url, options: options)
        } else if (playbackSession.playMethod == PlayMethod.local.rawValue) {
            guard let localFile = track.getLocalFile() else {
                // Worst case we can stream the file
                AbsLogger.info(message:"Unable to play local file. Resulting to streaming \(track.localFileId ?? "Unknown")")
                let urlstr = "\(address)/api/items/\(itemId)/file/\(ino)?token=\(Store.serverConfig!.token)"
                let url = URL(string: urlstr)!
                return AVURLAsset(url: url)
            }
            return AVURLAsset(url: localFile.contentPath)
        } else { // HLS Transcode
            var headers: [String: String] = [
                "Authorization": "Bearer \(Store.serverConfig!.token)"
            ]
            let contentUrl = "\(address)\(track.contentUrl ?? "")"
            if let customHeaders = Store.customHeaders, requestHostMatchesServer(contentUrl) {
                for (key, value) in customHeaders { headers[key] = value }
            }
            options["AVURLAssetHTTPHeaderFieldsKey"] = headers
            return AVURLAsset(url: URL(string: contentUrl)!, options: options)
        }
    }
    
    private func initAudioSession() {
        do {
            try AVAudioSession.sharedInstance().setCategory(.playback, mode: .spokenAudio)
        } catch {
            AbsLogger.error(message: "Failed to set AVAudioSession category", error: error)
        }
    }
    
    private func markAudioSessionAs(active: Bool) {
        do {
            try AVAudioSession.sharedInstance().setActive(active)
        } catch {
            AbsLogger.error(message:"Failed to set audio session as active=\(active)")
        }
    }
    
    // MARK: - iOS audio session notifications
    @objc private func handleInteruption(notification: Notification) {
        guard let userInfo = notification.userInfo,
            let typeValue = userInfo[AVAudioSessionInterruptionTypeKey] as? UInt,
            let type = AVAudioSession.InterruptionType(rawValue: typeValue) else {
                return
        }
        
        switch type {
            case .began:
                // A phone call, Siri, another app: iOS has stopped the sound already. Like on Android that counts as a pause,
                // otherwise the time until it is over would count as listening.
                let goesOn = self.isPlayingOrStarting
                self.pause(keepsAudioSession: true)

                // When interruption is from the app suspending then don't resume playback
                if #available(iOS 14.5, *) {
                    let reasonValue = userInfo[AVAudioSessionInterruptionReasonKey] as? UInt ?? 0
                    let reason = AVAudioSession.InterruptionReason(rawValue: reasonValue)
                    if (reason == .appWasSuspended) {
                        AbsLogger.info(message:"AVAudioSession was suspended")
                        return
                    }
                }
                self.isInterrupted = goesOn
            case .ended:
                // Not when it was paused before the call, or during it
                guard self.isInterrupted, let optionsValue = userInfo[AVAudioSessionInterruptionOptionKey] as? UInt else { return }
                self.isInterrupted = false
                let options = AVAudioSession.InterruptionOptions(rawValue: optionsValue)
                if options.contains(.shouldResume) {
                    self.play(allowSeekBack: true)
                }
            default: ()
        }
    }
    
    @objc private func handleRouteChange(notification: Notification) {
        guard let userInfo = notification.userInfo,
            let reasonValue = userInfo[AVAudioSessionRouteChangeReasonKey] as? UInt,
            let reason = AVAudioSession.RouteChangeReason(rawValue: reasonValue) else {
                return
        }
        
        switch reason {
        case .oldDeviceUnavailable:
            // Headphones, a Bluetooth speaker or the car are gone. iOS has stopped the sound.
            self.pause()
        default: ()
        }
    }
    
    // The end counts as a pause, like on Android. Otherwise the time until the player is closed would count as listening.
    @objc private func handlePlayedToEnd(notification: Notification) {
        guard let playerItem = notification.object as? AVPlayerItem, playerItem === self.allPlayerItems.last else { return }
        // getCurrentTime() falls back to this when the player has already let go of the last item
        if let session = self.getPlaybackSession() {
            try? session.update { session.currentTime = session.totalDuration }
        }
        DispatchQueue.runOnMainQueue {
            self.hasEnded = true
            // A sleep timer for the end of the last chapter ends here too, and it may have paused already
            let isSleepTime = !self.isPlaying() || self.sleepTimeChapterStopAt != nil
            // With the app in front the web part starts the next book of the series, see checkAutoplayNext() in AudioPlayer.vue.
            // In the background it is asleep, and would do that when the phone is unlocked in the morning. So it isn't told
            // then, and native code does it, see playNextInSeries() in AbsAudioPlayer.swift.
            let isInBackground = UIApplication.shared.applicationState == .background
            self.tellsWebPartAboutEnd = !isSleepTime && !isInBackground
            self.isWaitingForNext = !isSleepTime && Store.playsNextInSeries
            self.pause(keepsAudioSession: self.isWaitingForNext)
            guard self.isWaitingForNext else { return }
            PlayerHandler.waitForNext()
            if isInBackground { NotificationCenter.default.post(name: NSNotification.Name(PlayerEvents.nextWanted.rawValue), object: nil) }
        }
    }

    func stopWaitingForNext() {
        self.isWaitingForNext = false
    }

    // MARK: - Now playing
    func setupRemoteTransportControls() {
        DispatchQueue.runOnMainQueue {
            UIApplication.shared.beginReceivingRemoteControlEvents()
        }
        let commandCenter = MPRemoteCommandCenter.shared()
        let deviceSettings = Database.shared.getDeviceSettings()
        let jumpForwardTime = deviceSettings.jumpForwardTime
        let jumpBackwardsTime = deviceSettings.jumpBackwardsTime
        
        commandCenter.playCommand.isEnabled = true
        commandCenter.playCommand.removeTarget(nil)
        commandCenter.playCommand.addTarget { [weak self] event in
            guard let strongSelf = self else { return .commandFailed }
            if strongSelf.isPlaying() {
                strongSelf.pause()
            } else {
                strongSelf.play(allowSeekBack: true)
            }
            return .success
        }

        commandCenter.pauseCommand.isEnabled = true
        commandCenter.pauseCommand.removeTarget(nil)
        commandCenter.pauseCommand.addTarget { [weak self] event in
            guard let strongSelf = self else { return .commandFailed }
            if strongSelf.isPlayingOrStarting {
                strongSelf.pause()
            } else {
                strongSelf.play(allowSeekBack: true)
            }
            return .success
        }

        commandCenter.togglePlayPauseCommand.isEnabled = true
        commandCenter.togglePlayPauseCommand.removeTarget(nil)
        commandCenter.togglePlayPauseCommand.addTarget { [weak self] event in
            guard let strongSelf = self else { return .commandFailed }
            if strongSelf.isPlaying() {
                strongSelf.pause()
            } else {
                strongSelf.play(allowSeekBack: true)
            }
            return .success
        }
        
        commandCenter.skipForwardCommand.isEnabled = true
        commandCenter.skipForwardCommand.removeTarget(nil)
        commandCenter.skipForwardCommand.preferredIntervals = [NSNumber(value: jumpForwardTime)]
        commandCenter.skipForwardCommand.addTarget { [weak self] event in
            guard let command = event.command as? MPSkipIntervalCommand else {
                return .noSuchContent
            }
            guard let currentTime = self?.getCurrentTime() else {
                return .commandFailed
            }
            self?.seek(currentTime + command.preferredIntervals[0].doubleValue, from: "remote")
            return .success
        }
        commandCenter.skipBackwardCommand.isEnabled = true
        commandCenter.skipBackwardCommand.removeTarget(nil)
        commandCenter.skipBackwardCommand.preferredIntervals = [NSNumber(value: jumpBackwardsTime)]
        commandCenter.skipBackwardCommand.addTarget { [weak self] event in
            guard let command = event.command as? MPSkipIntervalCommand else {
                return .noSuchContent
            }
            guard let currentTime = self?.getCurrentTime() else {
                return .commandFailed
            }
            self?.seek(currentTime - command.preferredIntervals[0].doubleValue, from: "remote")
            return .success
        }
        
        commandCenter.nextTrackCommand.isEnabled = true
        commandCenter.nextTrackCommand.removeTarget(nil)
        commandCenter.nextTrackCommand.addTarget { [weak self] _ in
            guard let currentTime = self?.getCurrentTime() else {
                return .commandFailed
            }
            self?.seek(currentTime + Double(jumpForwardTime), from: "remote")
            return .success
        }
        commandCenter.previousTrackCommand.isEnabled = true
        commandCenter.previousTrackCommand.removeTarget(nil)
        commandCenter.previousTrackCommand.addTarget { [weak self] _ in
            guard let currentTime = self?.getCurrentTime() else {
                return .commandFailed
            }
            self?.seek(currentTime - Double(jumpBackwardsTime), from: "remote")
            return .success
        }

        commandCenter.changePlaybackPositionCommand.isEnabled = deviceSettings.allowSeekingOnMediaControls
        commandCenter.changePlaybackPositionCommand.removeTarget(nil)
        commandCenter.changePlaybackPositionCommand.addTarget { [weak self] event in
            guard let event = event as? MPChangePlaybackPositionCommandEvent else {
                return .noSuchContent
            }
            
            // Adjust seek time if chapter track is being used
            var seekTime = event.positionTime
            if PlayerSettings.main().chapterTrack {
                if let session = self?.getPlaybackSession(), let currentChapter = session.getCurrentChapter() {
                    seekTime += currentChapter.start
                }
            }
            self?.seek(seekTime, from: "remote")
            return .success
        }
        
        commandCenter.changePlaybackRateCommand.isEnabled = true
        commandCenter.changePlaybackRateCommand.removeTarget(nil)
        commandCenter.changePlaybackRateCommand.supportedPlaybackRates = [0.5, 0.75, 1.0, 1.25, 1.5, 2]
        commandCenter.changePlaybackRateCommand.addTarget { [weak self] event in
            guard let event = event as? MPChangePlaybackRateCommandEvent else {
                return .noSuchContent
            }
            
            self?.setPlaybackRate(event.playbackRate)
            return .success
        }
    }
    private func updateNowPlaying() {
        NotificationCenter.default.post(name: NSNotification.Name(PlayerEvents.update.rawValue), object: nil)
        if let session = self.getPlaybackSession(), let currentChapter = session.getCurrentChapter(), PlayerSettings.main().chapterTrack {
            NowPlayingInfo.shared.update(
                duration: currentChapter.getRelativeChapterEndTime(),
                currentTime: currentChapter.getRelativeChapterCurrentTime(sessionCurrentTime: session.currentTime),
                rate: self.rateManager.rate,
                defaultRate: self.rateManager.defaultRate,
                chapterName: currentChapter.title,
                chapterNumber: (session.chapters.firstIndex(of: currentChapter) ?? 0) + 1,
                chapterCount: session.chapters.count
            )
        } else if let duration = self.getDuration(), let currentTime = self.getCurrentTime() {
            NowPlayingInfo.shared.update(duration: duration, currentTime: currentTime, rate: self.rateManager.rate, defaultRate: self.rateManager.defaultRate)
        }
    }
    
    // MARK: - Observer
    public override func observeValue(forKeyPath keyPath: String?, of object: Any?, change: [NSKeyValueChangeKey : Any]?, context: UnsafeMutableRawPointer?) {
        if context == &playerContext {
            if keyPath == #keyPath(AVPlayer.currentItem) {
                NotificationCenter.default.post(name: NSNotification.Name(PlayerEvents.update.rawValue), object: nil)
                AbsLogger.info(message:"WARNING: Item ended")

                if audioPlayer.currentItem == nil {
                   // if the queue is rebuilding, we expect the current item may be nil
                   // or, while it should be playing, that a track has failed to load (see watchStream)
                   if self.isRebuildingQueue || self.isPlaying() {
                     return
                   }
                   AbsLogger.info(message:"Player ended or next item is nil, marking ended")
                   if !self.isWaitingForNext { self.markAudioSessionAs(active: false) }
                }
            }
        } else {
            super.observeValue(forKeyPath: keyPath, of: object, change: change, context: context)
            return
        }
    }
    
    public static var instance: AudioPlayer?
}
