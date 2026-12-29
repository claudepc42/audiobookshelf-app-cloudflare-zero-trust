//
//  PlayerProgressSync.swift
//  App
//
//  Created by Ron Heft on 8/19/22.
//

import Foundation
import UIKit
import RealmSwift

class PlayerProgress {
    public static let shared = PlayerProgress()
    
    /// Like in MediaProgressSyncer.kt less often on a metered network. In Low Power Mode too, to save the battery.
    private static var secondsBetweenSyncs: TimeInterval {
        return EndpointResolver.shared.isMetered || ProcessInfo.processInfo.isLowPowerModeEnabled ? 60 : 15
    }
    
    private init() {}
    
    
    // MARK: - SYNC HOOKS

    /// Saves the position on the phone: in the session, and for a download also in its local media progress. This happens
    /// right away on the calling thread, so saves stay in order and a slow server can't hold them up.
    /// - Parameter listeningSince: Since when it has been playing, nil while paused
    /// - Returns: The saved session, for send()
    public func save(_ session: PlaybackSession, currentTime: Double, listeningSince: Date?) -> PlaybackSession? {
        guard !currentTime.isNaN else { return nil } // Prevent bad data on player stop
        do {
            try updateLocalSession(session, currentTime: currentTime, listeningSince: listeningSince)
            guard !session.isInvalidated else { return nil }
            let savedSession = session.freeze()
            try updateLocalMediaProgressFromLocalSession(savedSession)
            return savedSession
        } catch {
            AbsLogger.error(message: "Failed to save progress \(error)", error: error)
            return nil
        }
    }

    /// Sends a saved session to the server, unless the server already has it
    @discardableResult
    public func send(_ session: PlaybackSession?, rateLimit: Bool) async -> MediaSyncResult? {
        guard let sessionId = session?.id else { return nil }
        let backgroundToken = await UIApplication.shared.beginBackgroundTask(withName: "ABS:syncFromPlayer")
        let request = await MainActor.run { () -> Task<MediaSyncResult?, Never> in
            let previousRequest = lastRequest
            let request = Task { () -> MediaSyncResult? in
                _ = await previousRequest?.value
                do {
                    return try await self.updateServerSessionFromLocalSession(sessionId: sessionId, rateLimitSync: rateLimit)
                } catch {
                    AbsLogger.error(message: "Failed to send progress \(error)", error: error)
                    return nil
                }
            }
            lastRequest = request
            return request
        }
        let syncResult = await request.value
        await UIApplication.shared.endBackgroundTask(backgroundToken)
        return syncResult
    }

    // One request at a time. Side by side, the save of the timer and that of a pause both sent the same listening time.
    @MainActor private var lastRequest: Task<MediaSyncResult?, Never>?
    private var lastRequestAt = Date.distantPast

    // The server adds up the listening time of a streaming session, so it is sent only what it doesn't have yet. The
    // session itself keeps the total, which is what the server expects when a session is sent after a restart.
    private var listeningTimeSent: [String: Double] = [:]

    private var failedSyncs = 0


    // MARK: - SYNC LOGIC

    private func updateLocalSession(_ session: PlaybackSession, currentTime: Double, listeningSince: Date?) throws {
        try session.update {
            session.realm?.refresh()
            
            let nowInSeconds = Date().timeIntervalSince1970
            let nowInMilliseconds = nowInSeconds * 1000
            
            if let listeningSince = listeningSince {
                // From the last save, or from Play when that came later: in between it was paused
                let lastUpdateInSeconds = (session.updatedAt ?? 0) / 1000
                session.timeListening += nowInSeconds - max(lastUpdateInSeconds, listeningSince.timeIntervalSince1970)
            }
            
            session.currentTime = currentTime
            session.updatedAt = nowInMilliseconds
        }
    }
    
    private func updateLocalMediaProgressFromLocalSession(_ session: PlaybackSession) throws {
        guard session.isLocal else { return }
        
        let localMediaProgress = try LocalMediaProgress.fetchOrCreateLocalMediaProgress(localMediaProgressId: session.localMediaProgressId, localLibraryItemId: session.localLibraryItem?.id, localEpisodeId: session.episodeId)
        guard let localMediaProgress = localMediaProgress else {
            // Local media progress should have been created
            // If we're here, it means a library id is invalid
            return
        }

        try localMediaProgress.updateFromPlaybackSession(session)
        
        AbsLogger.info(message:"Local progress saved to the database")
        
        // Send the local progress back to front-end
        NotificationCenter.default.post(name: NSNotification.Name(PlayerEvents.localProgress.rawValue), object: nil)
    }
    
    private func updateAllServerSessionFromLocalSession() async throws {
        try await withThrowingTaskGroup(of: Void.self) { [self] group in
            for session in try Realm(queue: nil).objects(PlaybackSession.self).where({ $0.serverConnectionConfigId == Store.serverConfig?.id }) {
                let sessionId = session.id
                group.addTask {
                    _ = try await self.updateServerSessionFromLocalSession(sessionId: sessionId)
                }
            }
            try await group.waitForAll()
        }
    }
    
    @discardableResult
    private func updateServerSessionFromLocalSession(sessionId: String, rateLimitSync: Bool = false) async throws -> MediaSyncResult {
        let notSent = MediaSyncResult(serverSyncAttempted: false, serverSyncSuccess: nil, serverSyncMessage: nil)

        guard let session = Database.shared.getPlaybackSession(id: sessionId)?.freeze() else { return notSent }
        // Like in MediaProgressSyncer.kt: a download of another account waits until that account is connected again
        guard session.serverConnectionConfigId == Store.serverConfig?.id else { return notSent }

        // False when a pause or the request before this one has sent everything already
        let isSending = session.hasUnsentChanges
        if isSending {
            // It is saved on the phone. No connection at all is not a failure to tell the user about.
            guard EndpointResolver.shared.isOnline else { return notSent }
            // If required, rate limit requests. A second less, because the timer that saves every 15 seconds can be a little early
            if rateLimitSync && Date().timeIntervalSince(lastRequestAt) < Self.secondsBetweenSyncs - 1 { return notSent }
            lastRequestAt = Date()
            AbsLogger.info(message:"Sending sessionId(\(session.id)) to server with currentTime(\(session.currentTime))")

            var success = false
            if session.isLocal {
                success = await ApiClient.reportLocalPlaybackProgress(session)
            } else {
                let playbackReport = PlaybackReport(currentTime: session.currentTime, duration: session.duration, timeListened: session.timeListening - (listeningTimeSent[session.id] ?? 0))
                success = await ApiClient.reportPlaybackProgress(report: playbackReport, sessionId: session.id)
                if success { listeningTimeSent[session.id] = session.timeListening }
            }
            noteSync(success)
            guard success else { return MediaSyncResult(serverSyncAttempted: true, serverSyncSuccess: false, serverSyncMessage: "Failed to sync playback progress") }
        }

        // Only now the server has it for sure. A session that isn't open in the player anymore can go.
        if let liveSession = session.thaw() {
            try liveSession.update {
                liveSession.serverUpdatedAt = session.updatedAt ?? 0
                if !liveSession.isActiveSession && !liveSession.hasUnsentChanges { liveSession.realm?.delete(liveSession) }
            }
        }

        return isSending ? MediaSyncResult(serverSyncAttempted: true, serverSyncSuccess: true, serverSyncMessage: nil) : notSent
    }
    
    /// Tells the web part when saves keep failing, the player shows it then
    private func noteSync(_ success: Bool) {
        failedSyncs = success ? 0 : failedSyncs + 1
        if success {
            NotificationCenter.default.post(name: NSNotification.Name(PlayerEvents.syncSuccess.rawValue), object: nil)
        } else if failedSyncs == 2 {
            NotificationCenter.default.post(name: NSNotification.Name(PlayerEvents.syncFailing.rawValue), object: nil)
            failedSyncs = 0
        }
    }

    // TODO: Unused for now
    private func updateLocalSessionFromServerMediaProgress() async throws {
        AbsLogger.info(message:"updateLocalSessionFromServerMediaProgress: Checking if local media progress was updated on server")
        guard let session = try Realm(queue: nil).objects(PlaybackSession.self).last(where: {
            $0.isActiveSession == true && $0.serverConnectionConfigId == Store.serverConfig?.id
        })?.freeze() else {
            AbsLogger.info(message:"updateLocalSessionFromServerMediaProgress: Failed to get session")
            return
        }
        
        // Fetch the current progress
        let progress = await ApiClient.getMediaProgress(libraryItemId: session.libraryItemId!, episodeId: session.episodeId)
        guard let progress = progress else {
            AbsLogger.info(message:"updateLocalSessionFromServerMediaProgress: No progress object")
            return
        }
        
        // Determine which session is newer
        let serverLastUpdate = progress.lastUpdate
        guard let localLastUpdate = session.updatedAt else {
            AbsLogger.info(message:"updateLocalSessionFromServerMediaProgress: No local session updatedAt")
            return
        }
        let serverCurrentTime = progress.currentTime
        let localCurrentTime = session.currentTime
        
        let serverIsNewerThanLocal = serverLastUpdate > localLastUpdate
        let currentTimeIsDifferent = serverCurrentTime != localCurrentTime
        
        // Update the session, if needed
        if serverIsNewerThanLocal && currentTimeIsDifferent {
            AbsLogger.info(message:"updateLocalSessionFromServerMediaProgress: Server has newer time than local serverLastUpdate=\(serverLastUpdate) localLastUpdate=\(localLastUpdate)")
            guard let session = session.thaw() else { return }
            try session.update {
                session.currentTime = serverCurrentTime
                session.updatedAt = serverLastUpdate
            }
            AbsLogger.info(message:"updateLocalSessionFromServerMediaProgress: Updated session currentTime newCurrentTime=\(serverCurrentTime) previousCurrentTime=\(localCurrentTime)")
            PlayerHandler.seek(amount: session.currentTime)
        } else {
            AbsLogger.info(message:"updateLocalSessionFromServerMediaProgress: Local session does not need updating; local has latest progress")
        }
    }
    
}
