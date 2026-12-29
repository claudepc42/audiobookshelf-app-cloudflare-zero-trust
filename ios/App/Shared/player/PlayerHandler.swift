//
//  PlayerHandler.swift
//  App
//
//  Created by Rasmus Krämer on 11.04.22.
//

import Foundation
import AVFoundation
import RealmSwift
import UIKit

class PlayerHandler {
    private static var player: AudioPlayer?
    // What is left of a sleep timer that goes on with the next book, like on Android
    private static var sleepTimeToKeep: (seconds: Double, since: Date)?
    
    public static func startPlayback(sessionId: String, playWhenReady: Bool, playbackRate: Float) {
        guard let session = Database.shared.getPlaybackSession(id: sessionId) else { return }

        // The same book can go on as a transcode, then the sleep timer does too
        let sleepChapterEnd = player?.getPlaybackSession()?.mediaItemId == session.mediaItemId ? player?.sleepTimeChapterStopAt : nil
        if let sleepTime = player?.sleepTimeRemaining { sleepTimeToKeep = (sleepTime, Date()) }

        // Clean up the existing player, syncing + recording its final progress as a "Pause"
        // (matches the prior behavior when switching sessions mid-playback)
        resetPlayer(firing: .pause)

        // Cleanup and sync old sessions
        cleanupOldSessions(currentSessionId: sessionId)

        // Set now playing info
        NowPlayingInfo.shared.setSessionMetadata(metadata: NowPlayingMetadata(id: session.id, itemId: session.libraryItemId!, title: session.displayTitle ?? "Unknown title", author: session.displayAuthor, series: nil, isLocal: session.isLocal, serverAddress: session.serverAddress))

        // Create the audio player
        player = AudioPlayer(sessionId: sessionId, playWhenReady: playWhenReady, playbackRate: playbackRate)

        if let sleepTime = sleepTimeToKeep, Date().timeIntervalSince(sleepTime.since) < 60 {
            player?.setSleepTimer(secondsUntilSleep: sleepTime.seconds)
        } else if let sleepChapterEnd = sleepChapterEnd {
            player?.setChapterSleepTimer(stopAt: sleepChapterEnd)
        }
        sleepTimeToKeep = nil
    }

    /// True for a moment after the end of a book, until the next one starts
    static var isWaitingForNext: Bool { player?.isWaitingForNext ?? false }

    /// Keeps the app running after the end of a book until the next one has started. The audio is kept too: an app in the
    /// background that gave it away can't start playing again.
    static func waitForNext() {
        var backgroundTask = UIBackgroundTaskIdentifier.invalid
        let endWaiting = { [weak endedPlayer = player] in
            guard backgroundTask != .invalid else { return }
            endedPlayer?.stopWaitingForNext()
            if !getPlayWhenReady() { try? AVAudioSession.sharedInstance().setActive(false) }
            UIApplication.shared.endBackgroundTask(backgroundTask)
            backgroundTask = .invalid
        }
        backgroundTask = UIApplication.shared.beginBackgroundTask(withName: "ABS:waitForNext", expirationHandler: endWaiting)
        DispatchQueue.main.asyncAfter(deadline: .now() + 25, execute: endWaiting)
    }

    public static func stopPlayback(currentSessionId: String? = nil, isStartingAnother: Bool = false) {
        sleepTimeToKeep = isStartingAnother ? player?.sleepTimeRemaining.map { ($0, Date()) } : nil
        resetPlayer(firing: .stop)
        cleanupOldSessions(currentSessionId: currentSessionId)
        NowPlayingInfo.shared.reset()
    }
    
    public static var paused: Bool {
        get {
            guard let player = player else { return true }
            return player.rateManager.rate == 0.0
        }
        set(paused) {
            if paused {
                self.player?.pause()
            } else {
                self.player?.play(allowSeekBack: true)
            }
        }
    }
    
    public static func getCurrentTime() -> Double? {
        self.player?.getCurrentTime()
    }
    
    /// True if it is playing, or will be as soon as it is ready
    public static func getPlayWhenReady() -> Bool {
        return player?.isPlayingOrStarting ?? false
    }
    
    public static func setPlaybackSpeed(speed: Float) {
        self.player?.setPlaybackRate(speed)
    }
    
    public static func setChapterTrack() {
        self.player?.setChapterTrack()
    }

    public static func getSleepTimeRemaining() -> Double? {
        return self.player?.getSleepTimeRemaining()
    }
    
    public static func setSleepTime(secondsUntilSleep: Double) {
        self.player?.setSleepTimer(secondsUntilSleep: secondsUntilSleep)
    }
    
    public static func setChapterSleepTime(stopAt: Double) {
        self.player?.setChapterSleepTimer(stopAt: stopAt)
    }
    
    public static func increaseSleepTime(increaseSeconds: Double) {
        self.player?.increaseSleepTime(extraTimeInSeconds: increaseSeconds)
    }
    
    public static func decreaseSleepTime(decreaseSeconds: Double) {
        self.player?.decreaseSleepTime(removeTimeInSeconds: decreaseSeconds)
    }
    
    public static func cancelSleepTime() {
        self.player?.removeSleepTimer()
    }
    
    public static func getPlayMethod() -> Int? {
        self.player?.getPlayMethod()
    }
    
    public static func getPlaybackSession() -> PlaybackSession? {
        guard let player = player else { return nil }

        return player.getPlaybackSession()
    }
    
    /// - Returns: The saved session, for PlayerProgress.send()
    public static func savePosition() -> PlaybackSession? {
        guard let player = player else { return nil }
        return player.savePosition(listeningSince: player.unsavedListeningSince)
    }

    public static func seekForward(amount: Double) {
        guard let player = player else { return }
        guard player.isInitialized() else { return }
        guard let currentTime = player.getCurrentTime() else { return }
        
        let destinationTime = currentTime + amount
        player.seek(destinationTime, from: "handler")
    }
    
    public static func seekBackward(amount: Double) {
        guard let player = player else { return }
        guard player.isInitialized() else { return }
        guard let currentTime = player.getCurrentTime() else { return }
        
        let destinationTime = currentTime - amount
        player.seek(destinationTime, from: "handler")
    }
    
    public static func seek(amount: Double) {
        guard let player = player else { return }
        guard player.isInitialized() else { return }
        
        player.seek(amount, from: "handler")
    }
    
    public static func getMetdata() -> PlaybackMetadata? {
        guard let player = player else { return nil }
        guard player.isInitialized() else { return nil }

        return PlaybackMetadata(
            duration: player.getDuration() ?? 0,
            currentTime: player.getCurrentTime() ?? 0,
            playerState: player.getPlayerState()
        )
    }
    
    public static func updateRemoteTransportControls() {
        self.player?.setupRemoteTransportControls()
    }
    
    // MARK: - Helper logic
    
    private static func cleanupOldSessions(currentSessionId: String?) {
        do {
            let realm = try Realm()
            // Also those of another server, a download plays without a connection to its own
            let oldSessions = realm.objects(PlaybackSession.self) .where({
                $0.isActiveSession == true
            })
            try realm.write {
                for s in oldSessions {
                    if s.id != currentSessionId {
                        s.isActiveSession = false
                    }
                }
            }
        } catch {
            debugPrint("Failed to cleanup sessions")
            debugPrint(error)
        }
    }
    
    /// Which history event a torn-down player's final sync result should be attached to.
    private enum TerminalEventKind {
        case pause  // session-switch cleanup (startPlayback) — playback is continuing, just on a new session
        case stop   // an explicit stop (stopPlayback) — playback is genuinely ending
    }

    /// Tears down the current player, syncing its final progress and recording exactly one
    /// terminal history event carrying that sync's real result.
    ///
    /// Matches MediaProgressSyncer.kt's stop()/pause() flow: sync first, then fire the event
    /// with whatever result came back. The position is saved before the player is gone. The event
    /// uses that saved (frozen) session: send() removes the live one once the server has it.
    private static func resetPlayer(firing eventKind: TerminalEventKind) {
        guard let currentPlayer = player else { return }

        let wasPlaying = currentPlayer.isPlaying()
        let session = savePosition()

        currentPlayer.destroy()
        player = nil

        guard let session = session else { return }
        Task {
            let syncResult = await PlayerProgress.shared.send(session, rateLimit: false)
            if !session.isLocal && session.serverConnectionConfigId == Store.serverConfig?.id { ApiClient.closePlaybackSession(session.id) }
            switch eventKind {
            case .stop:
                MediaEventManager.stopEvent(session, syncResult: syncResult)
            case .pause:
                if wasPlaying {
                    MediaEventManager.pauseEvent(session, syncResult: syncResult)
                }
            }
        }
    }
}
