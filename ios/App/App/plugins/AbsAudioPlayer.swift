//
//  AbsAudioPlayer.swift
//  App
//
//  Created by Rasmus Krämer on 13.04.22.
//

import Foundation
import Capacitor
import RealmSwift
import Network

@objc(AbsAudioPlayer)
public class AbsAudioPlayer: CAPPlugin, CAPBridgedPlugin {
    public var identifier = "AbsAudioPlayerPlugin"
    public var jsName = "AbsAudioPlayer"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "onReady", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "prepareLibraryItem", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "closePlayback", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setPlaybackSpeed", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setChapterTrack", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "playPlayer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "pausePlayer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "playPause", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "seek", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "seekForward", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "seekBackward", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getCurrentTime", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancelSleepTimer", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "decreaseSleepTime", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "increaseSleepTime", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getSleepTimerTime", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setSleepTimer", returnType: CAPPluginReturnPromise)
    ]

    private var initialPlayWhenReady = false
    private var monitor: NWPathMonitor?
    private let queue = DispatchQueue.global(qos: .background)

    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(sendMetadata), name: NSNotification.Name(PlayerEvents.update.rawValue), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(sendPlaybackClosedEvent), name: NSNotification.Name(PlayerEvents.closed.rawValue), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(sendMetadata), name: UIApplication.didBecomeActiveNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(sendMetadata), name: UIApplication.willEnterForegroundNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(sendSleepTimerSet), name: NSNotification.Name(PlayerEvents.sleepSet.rawValue), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(sendSleepTimerEnded), name: NSNotification.Name(PlayerEvents.sleepEnded.rawValue), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(onPlaybackFailed), name: NSNotification.Name(PlayerEvents.failed.rawValue), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(onLocalMediaProgressUpdate), name: NSNotification.Name(PlayerEvents.localProgress.rawValue), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(onMediaItemHistoryUpdated(_:)), name: NSNotification.Name(PlayerEvents.mediaItemHistoryUpdated.rawValue), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(playNextInSeries), name: NSNotification.Name(PlayerEvents.nextWanted.rawValue), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(playNextInSeries), name: UIApplication.didEnterBackgroundNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(sendProgressSyncFailing), name: NSNotification.Name(PlayerEvents.syncFailing.rawValue), object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(sendProgressSyncSuccess), name: NSNotification.Name(PlayerEvents.syncSuccess.rawValue), object: nil)

        self.bridge?.webView?.allowsBackForwardNavigationGestures = true;
        self.bridge?.webView?.scrollView.alwaysBounceVertical = false;

        setupNetworkMonitor()
    }

    deinit {
        monitor?.cancel()
    }

    @objc func onReady(_ call: CAPPluginCall) {
        // TODO: Was used to notify when Abs UI was ready so that last played media could be opened - this was buggy and removed
        call.resolve()
    }

    @objc func startPlaybackSession(_ session: PlaybackSession, playWhenReady: Bool, playbackRate: Float) throws {
        guard let libraryItemId = session.libraryItemId else { throw PlayerError.libraryItemIdNotSpecified }

        self.sendPrepareMetadataEvent(itemId: libraryItemId, playWhenReady: playWhenReady)
        self.sendPlaybackSession(session: try session.asDictionary())
        PlayerHandler.startPlayback(sessionId: session.id, playWhenReady: playWhenReady, playbackRate: playbackRate)
        self.sendMetadata()
    }

    @objc func prepareLibraryItem(_ call: CAPPluginCall) {
        guard let libraryItemId = call.getString("libraryItemId") else {
            AbsLogger.error(message: "No id provided")
            return call.resolve()
        }
        openLibraryItem(libraryItemId, episodeId: call.getString("episodeId"), startTimeOverride: call.getDouble("startTime"),
                        playWhenReady: call.getBool("playWhenReady", true), playbackRate: call.getFloat("playbackRate", 1)) { call.resolve($0) }
    }

    /// - Parameter done: Gets the session for the web part, empty if it couldn't be started
    private func openLibraryItem(_ libraryItemId: String, episodeId: String?, startTimeOverride: Double?, playWhenReady: Bool, playbackRate: Float, done: @escaping ([String: Any]) -> Void) {
        PlayerHandler.stopPlayback(isStartingAnother: true)

        let isLocalItem = libraryItemId.starts(with: "local_")
        if (isLocalItem) {
            let item = Database.shared.getLocalLibraryItem(localLibraryItemId: libraryItemId)
            let episode = item?.getPodcastEpisode(episodeId: episodeId)
            guard let playbackSession = item?.getPlaybackSession(episode: episode) else {
                AbsLogger.error(message: "Failed to get local playback session")
                return done([:])
            }

            do {
                if (startTimeOverride != nil) {
                    playbackSession.currentTime = startTimeOverride!
                }
                try playbackSession.save()
                try self.startPlaybackSession(playbackSession, playWhenReady: playWhenReady, playbackRate: playbackRate)
                done(try playbackSession.asDictionary())
            } catch(let exception) {
                AbsLogger.error(message: "Failed to start session for local item: \(exception)")
                debugPrint(exception)
                done([:])
            }
        } else { // Playing from the server
            ApiClient.startPlaybackSession(libraryItemId: libraryItemId, episodeId: episodeId, forceTranscode: false) { [weak self] session in
                guard let session = session else { return done([:]) }
                do {
                    if (startTimeOverride != nil) {
                        session.currentTime = startTimeOverride!
                    }
                    try session.save()
                    try self?.startPlaybackSession(session, playWhenReady: playWhenReady, playbackRate: playbackRate)
                    done(try session.asDictionary())
                } catch(let exception) {
                    AbsLogger.error(message: "Failed to start streaming session")
                    debugPrint(exception)
                    done([:])
                }
            }
        }
    }

    /**
     * Does what checkAutoplayNext() in AudioPlayer.vue does, when a book has ended while the app is in the background. Also
     * when the app goes there before the web part has got that far.
     */
    @objc func playNextInSeries() {
        guard PlayerHandler.isWaitingForNext, let session = PlayerHandler.getPlaybackSession(), session.episodeId == nil,
              let libraryItemId = session.libraryItemId, session.serverConnectionConfigId == Store.serverConfig?.id else { return }
        let sessionId = session.id

        Task { @MainActor [weak self] in
            guard let nextId = await ApiClient.getNextInSeries(after: libraryItemId) else { return }
            // Something else was started in the meantime
            guard let self = self, PlayerHandler.isWaitingForNext, PlayerHandler.getPlaybackSession()?.id == sessionId else { return }

            let localItem = Database.shared.getLocalLibraryItem(byServerLibraryItemId: nextId)
            // "Ask" can't be asked here
            if localItem == nil && EndpointResolver.shared.isCellular && Database.shared.getDeviceSettings().streamingUsingCellular != "ALWAYS" {
                AbsLogger.info(message: "Not playing the next book in the series, streaming on mobile data isn't allowed")
                return
            }
            AbsLogger.info(message: "Playing the next book in the series")
            self.openLibraryItem(localItem?.id ?? nextId, episodeId: nil, startTimeOverride: nil, playWhenReady: true, playbackRate: PlayerSettings.main().playbackRate) { _ in }
        }
    }

    /// Stops playback and closes session.
    @objc func closePlayback(_ call: CAPPluginCall) {
        AbsLogger.info(message: "Close playback")

        PlayerHandler.stopPlayback()
        call.resolve()
    }

    
    @objc func getCurrentTime(_ call: CAPPluginCall) {
        call.resolve([
            "value": PlayerHandler.getCurrentTime() ?? 0,
            "bufferedTime": PlayerHandler.getCurrentTime() ?? 0,
        ])
    }

    @objc func setPlaybackSpeed(_ call: CAPPluginCall) {
        let playbackRate = call.getFloat("value", 1.0)
        let settings = PlayerSettings.main()
        try? settings.update {
            settings.playbackRate = playbackRate
        }
        PlayerHandler.setPlaybackSpeed(speed: settings.playbackRate)
        call.resolve()
    }

    @objc func setChapterTrack(_ call: CAPPluginCall) {
        let chapterTrack = call.getBool("enabled", true)
        AbsLogger.info(message: String(chapterTrack))
        let settings = PlayerSettings.main()
        try? settings.update {
            settings.chapterTrack = chapterTrack
        }
        PlayerHandler.setChapterTrack()
        call.resolve()
    }

    @objc func playPlayer(_ call: CAPPluginCall) {
        PlayerHandler.paused = false
        call.resolve()
    }
    @objc func pausePlayer(_ call: CAPPluginCall) {
        PlayerHandler.paused = true
        call.resolve()
    }
    // I have no clue why but after i moved this block of code from above "playPlayer" to here the app stopped crashing. Move it back up if you want to
    @objc func playPause(_ call: CAPPluginCall) {
        PlayerHandler.paused = !PlayerHandler.paused
        call.resolve([ "playing": !PlayerHandler.paused ])
    }

    @objc func seek(_ call: CAPPluginCall) {
        PlayerHandler.seek(amount: call.getDouble("value", 0.0))
        call.resolve()
    }
    @objc func seekForward(_ call: CAPPluginCall) {
        PlayerHandler.seekForward(amount: call.getDouble("value", 0.0))
        call.resolve()
    }
    @objc func seekBackward(_ call: CAPPluginCall) {
        PlayerHandler.seekBackward(amount: call.getDouble("value", 0.0))
        call.resolve()
    }

    @objc func sendMetadata() {
        self.notifyListeners("onPlayingUpdate", data: [ "value": !PlayerHandler.paused ])
        if let metadata = try? PlayerHandler.getMetdata()?.asDictionary() {
            self.notifyListeners("onMetadata", data: metadata)
        }
    }
    @objc func sendPlaybackClosedEvent() {
        self.notifyListeners("onPlaybackClosed", data: [ "value": true ])
    }

    @objc func decreaseSleepTime(_ call: CAPPluginCall) {
        guard let timeString = call.getString("time") else { return call.resolve([ "success": false ]) }
        guard let time = Double(timeString) else { return call.resolve([ "success": false ]) }
        guard let _ = PlayerHandler.getSleepTimeRemaining() else { return call.resolve([ "success": false ]) }

        let seconds = time/1000
        PlayerHandler.decreaseSleepTime(decreaseSeconds: seconds)
        call.resolve()
    }

    @objc func increaseSleepTime(_ call: CAPPluginCall) {
        guard let timeString = call.getString("time") else { return call.resolve([ "success": false ]) }
        guard let time = Double(timeString) else { return call.resolve([ "success": false ]) }
        guard let _ = PlayerHandler.getSleepTimeRemaining() else { return call.resolve([ "success": false ]) }

        let seconds = time/1000
        PlayerHandler.increaseSleepTime(increaseSeconds: seconds)
        call.resolve()
    }

    @objc func setSleepTimer(_ call: CAPPluginCall) {
        guard let timeString = call.getString("time") else { return call.resolve([ "success": false ]) }
        guard let time = Double(timeString) else { return call.resolve([ "success": false ]) }
        let isChapterTime = call.getBool("isChapterTime", false)

        let seconds = time / 1000

        AbsLogger.info(message: "chapter time: \(isChapterTime)")
        if isChapterTime {
            PlayerHandler.setChapterSleepTime(stopAt: seconds)
            return call.resolve([ "success": true ])
        } else {
            PlayerHandler.setSleepTime(secondsUntilSleep: seconds)
            call.resolve([ "success": true ])
        }
    }

    @objc func cancelSleepTimer(_ call: CAPPluginCall) {
        PlayerHandler.cancelSleepTime()
        call.resolve()
    }

    @objc func getSleepTimerTime(_ call: CAPPluginCall) {
        call.resolve([
            "value": PlayerHandler.getSleepTimeRemaining() ?? 0
        ])
    }

    @objc func sendSleepTimerEnded() {
        self.notifyListeners("onSleepTimerEnded", data: [
            "value": PlayerHandler.getCurrentTime() ?? 0
        ])
    }

    @objc func sendSleepTimerSet() {
        self.notifyListeners("onSleepTimerSet", data: [
            "value": PlayerHandler.getSleepTimeRemaining() ?? 0
        ])
    }

    @objc func onLocalMediaProgressUpdate() {
        guard let localMediaProgressId = PlayerHandler.getPlaybackSession()?.localMediaProgressId else { return }
        guard let localMediaProgress = Database.shared.getLocalMediaProgress(localMediaProgressId: localMediaProgressId) else { return }
        guard let progressUpdate = try? localMediaProgress.asDictionary() else { return }
        AbsLogger.info(message: "Sending local progress back to the UI")
        self.notifyListeners("onLocalMediaProgressUpdate", data: progressUpdate)
    }

    @objc func onMediaItemHistoryUpdated(_ notification: Notification) {
        guard let mediaItemId = notification.object as? String else { return }
        guard let history = Database.shared.getMediaItemHistory(id: mediaItemId) else { return }
        guard let dict = try? history.asDictionary() else { return }
        self.notifyListeners("onMediaItemHistoryUpdated", data: dict)
    }

    @objc func sendProgressSyncFailing() {
        self.notifyListeners("onProgressSyncFailing", data: [:])
    }

    @objc func sendProgressSyncSuccess() {
        self.notifyListeners("onProgressSyncSuccess", data: [:])
    }

    @objc func onPlaybackFailed() {
        if (PlayerHandler.getPlayMethod() == PlayMethod.directplay.rawValue) {
            let playWhenReady = PlayerHandler.getPlayWhenReady()
            let resumeTime = PlayerHandler.getCurrentTime() ?? 0
            let failedSession = PlayerHandler.savePosition()
            let libraryItemId = failedSession?.libraryItemId ?? ""
            let episodeId = failedSession?.episodeId ?? nil
            AbsLogger.info(message: "Forcing Transcode")

            // If direct playing then fallback to transcode
            Task { @MainActor [weak self] in
                // The server starts a transcode at the position it has, so tell it the current one first. When it has
                // forgotten the session, it takes it as one that was played offline.
                let syncResult = await PlayerProgress.shared.send(failedSession, rateLimit: false)
                if syncResult?.serverSyncSuccess != true, let failedSession = failedSession {
                    _ = await ApiClient.reportLocalPlaybackProgress(failedSession)
                }
                let session = await withCheckedContinuation { continuation in
                    ApiClient.startPlaybackSession(libraryItemId: libraryItemId, episodeId: episodeId, forceTranscode: true) { continuation.resume(returning: $0) }
                }
                if let session = session {
                    // Never back to an older position, like on Android
                    session.currentTime = max(session.currentTime, resumeTime)
                    await ApiClient.waitForTranscode(session)
                }

                // Closed, or something else was started in the meantime
                guard let self = self, PlayerHandler.getPlaybackSession()?.id == failedSession?.id else { return }
                guard let session = session else { return self.stopFailedPlayback() }
                do {
                    try session.save()
                    PlayerHandler.startPlayback(sessionId: session.id, playWhenReady: playWhenReady, playbackRate: PlayerSettings.main().playbackRate)
                    self.sendPlaybackSession(session: try session.asDictionary())
                    self.sendMetadata()
                } catch(let exception) {
                    AbsLogger.error(message: "Failed to start transcoded session")
                    debugPrint(exception)
                }
            }
        } else {
            self.stopFailedPlayback()
        }

    }

    private func stopFailedPlayback() {
        self.notifyListeners("onPlaybackFailed", data: [
            "value": "Playback Error"
        ])
        // Not right away, this can be called by the player itself
        DispatchQueue.main.async { PlayerHandler.stopPlayback() }
    }

    @objc func sendPrepareMetadataEvent(itemId: String, playWhenReady: Bool) {
        self.notifyListeners("onPrepareMedia", data: [
            "audiobookId": itemId,
            "playWhenReady": playWhenReady,
        ])
    }

    @objc func sendPlaybackSession(session: [String: Any]) {
        self.notifyListeners("onPlaybackSession", data: session)
    }

    private func setupNetworkMonitor() {
        monitor = NWPathMonitor()
        monitor?.pathUpdateHandler = { [weak self] path in
            guard let self = self else { return }

            let isUnmetered = !path.isExpensive && !path.isConstrained

            DispatchQueue.main.async {
                self.notifyNetworkMeteredChanged(isUnmetered: isUnmetered)
            }
        }
        monitor?.start(queue: queue)
    }

    private func notifyNetworkMeteredChanged(isUnmetered: Bool) {
        let data: [String: Any] = ["value": isUnmetered]
        self.notifyListeners("onNetworkMeteredChanged", data: data)
    }
}

enum PlayerError: String, Error {
    case libraryItemIdNotSpecified = "No libraryItemId provided on session"
}
