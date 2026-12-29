//
//  ApiClient.swift
//  App
//
//  Created by Rasmus Krämer on 13.04.22.
//

import Foundation
import Alamofire
import RealmSwift

class ApiClient {
    private static let secureStorage = SecureStorage()

    /// The headers for a request to exactly this URL. The address in use can change at any moment, also right in between.
    private static func baseHeaders(for url: String = Store.effectiveAddress) -> HTTPHeaders {
        var headers: HTTPHeaders = [
            "Authorization": "Bearer \(Store.serverConfig!.token)"
        ]
        // Mirrors AudioPlayer.swift's requestHostMatchesServer: CF Zero Trust cookies/
        // service-token headers are only meant for the primary (Cloudflare-fronted)
        // address. Store.effectiveAddress can resolve to a LAN address instead when
        // LAN routing is active, and without this check those credentials would be
        // sent to the LAN host too — a real credential-disclosure bug, not just a
        // wasted header, since the LAN connection isn't behind Cloudflare at all.
        // See Store.requestTargetIsPrimaryServer for why this must be an exact origin match.
        if let customHeaders = Store.customHeaders, !customHeaders.isEmpty, Store.requestTargetIsPrimaryServer(url) {
            for (key, value) in customHeaders {
                headers.add(name: key, value: value)
            }
        }
        return headers
    }

    /// Loads a picture. Without the custom headers Cloudflare answers with its login page instead, see CoverLoadHelper.kt.
    public static func getData(from url: URL, completion: @escaping (UIImage?) -> Void) {
        var request = URLRequest(url: url)
        if let customHeaders = Store.customHeaders, Store.requestTargetIsPrimaryServer(url.absoluteString) {
            // Without this URLSession can override or drop a Cookie header that was set by hand
            request.httpShouldHandleCookies = false
            for (key, value) in customHeaders { request.setValue(value, forHTTPHeaderField: key) }
        }
        URLSession.shared.dataTask(with: request) { data, _, _ in
            completion(data.flatMap { UIImage(data: $0) })
        }.resume()
    }
    
    public static func postResource<T: Decodable>(endpoint: String, parameters: [String: Any], decodable: T.Type = T.self, callback: ((_ param: T) -> Void)?) {
        if (Store.serverConfig == nil) {
            AbsLogger.error(message: "Server config not set")
            return
        }
        
        let headers = baseHeaders()
        
        AF.request("\(Store.effectiveAddress)/\(endpoint)", method: .post, parameters: parameters, encoding: JSONEncoding.default, headers: headers).responseDecodable(of: decodable) { response in
            switch response.result {
            case .success(let obj):
                callback?(obj)
            case .failure(let error):
                AbsLogger.error(message: "api request to \(endpoint) failed")
                print(error)
            }
        }
    }
    
    public static func postResource<T: Encodable, U: Decodable>(endpoint: String, parameters: T, decodable: U.Type = U.self, callback: ((_ param: U) -> Void)?) {
        if (Store.serverConfig == nil) {
            AbsLogger.error(message: "Server config not set")
            return
        }
        
        let headers = baseHeaders()
        
        AF.request("\(Store.effectiveAddress)/\(endpoint)", method: .post, parameters: parameters, encoder: JSONParameterEncoder.default, headers: headers).responseDecodable(of: decodable) { response in
            switch response.result {
            case .success(let obj):
                callback?(obj)
            case .failure(let error):
                AbsLogger.error(message: "api request to \(endpoint) failed")
                print(error)
            }
        }
    }
    
    public static func postResource<T:Encodable>(endpoint: String, parameters: T) async -> Bool {
        return await withCheckedContinuation { continuation in
            postResource(endpoint: endpoint, parameters: parameters) { success in
                continuation.resume(returning: success)
            }
        }
    }
    
    public static func postResource<T:Encodable>(endpoint: String, parameters: T, callback: ((_ success: Bool) -> Void)?) {
        if (Store.serverConfig == nil) {
            AbsLogger.error(message: "Server config not set")
            callback?(false)
            return
        }
        
        let headers = baseHeaders()
        
        AF.request("\(Store.effectiveAddress)/\(endpoint)", method: .post, parameters: parameters, encoder: JSONParameterEncoder.default, headers: headers).response { response in
            switch response.result {
            case .success(_):
                callback?(true)
            case .failure(let error):
                AbsLogger.error(message: "api request to \(endpoint) failed")
                print(error)
                
                callback?(false)
            }
        }
    }
    
    public static func patchResource<T: Encodable>(endpoint: String, parameters: T, callback: ((_ success: Bool) -> Void)?) {
        if (Store.serverConfig == nil) {
            AbsLogger.error(message: "Server config not set")
            callback?(false)
            return
        }
        
        let headers = baseHeaders()
        
        AF.request("\(Store.effectiveAddress)/\(endpoint)", method: .patch, parameters: parameters, encoder: JSONParameterEncoder.default, headers: headers).response { response in
            switch response.result {
            case .success(_):
                callback?(true)
            case .failure(let error):
                AbsLogger.error(message: "api request to \(endpoint) failed")
                print(error)
                callback?(false)
            }
        }
    }
    
    public static func getResource<T: Decodable>(endpoint: String, decodable: T.Type = T.self) async -> T? {
        return await withCheckedContinuation { continuation in
            getResource(endpoint: endpoint, decodable: decodable) { result in
                continuation.resume(returning: result)
            }
        }
    }
    
    public static func getResource<T: Decodable>(endpoint: String, decodable: T.Type = T.self, callback: ((_ param: T?) -> Void)?) {
        if (Store.serverConfig == nil) {
            AbsLogger.error(message: "Server config not set")
            callback?(nil)
            return
        }
        
        let headers = baseHeaders()
        
        AF.request("\(Store.effectiveAddress)/\(endpoint)", method: .get, encoding: JSONEncoding.default, headers: headers).responseDecodable(of: decodable) { response in
            switch response.result {
                case .success(let obj):
                    callback?(obj)
                case .failure(let error):
                    AbsLogger.error(message: "api request to \(endpoint) failed")
                    print(error)
            }
        }
    }
    
    // MARK: - Token Refresh Handling

    // Port of ApiHandler.kt's token refresh. Everything here runs on the main queue, where Alamofire delivers
    // its replies, so the state needs no lock.

    /// A request as it was sent. The active server, its token and its address can all change before the reply.
    private struct SentRequest {
        let endpoint: String
        let url: String
        let headers: HTTPHeaders
        let configId: String
        let token: String
        let usedLan: Bool
        // As long as OkHttp waits on Android. The default of 60 seconds is too long to find out that the LAN is gone.
        var timeout: TimeInterval { usedLan ? 10 : 60 }
    }

    /// The server a refresh is for, as plain values: a live Realm object must not be kept while waiting
    private struct RefreshServer {
        let id: String
        let name: String
        let address: String
        let customHeaders: [String: String]
    }

    private enum RefreshOutcome {
        case refreshed
        /// The server refused the refresh token (401/403), so the session is over
        case rejected
        /// No network, a timeout, 429, 5xx or a CF login page say nothing about the refresh token
        case failed
    }

    // The server replaces the refresh token on every refresh. Two at once would spend the same token, and the
    // second would look like a dead session. Requests that get a 401 meanwhile wait for the one that is running.
    private static var isRefreshingToken = false
    private static var waitingForRefresh: [(RefreshOutcome) -> Void] = []

    private static func prepareRequest(_ endpoint: String) -> SentRequest? {
        guard let config = Store.serverConfig else {
            AbsLogger.error(message: "Server config not set")
            return nil
        }
        let address = EndpointResolver.shared.addressFor(config)
        let url = "\(address)/\(endpoint)"
        EndpointResolver.shared.noteUse(config, url: url)
        return SentRequest(
            endpoint: endpoint,
            url: url,
            headers: baseHeaders(for: url),
            configId: config.id,
            token: config.token,
            usedLan: address != config.address && address == config.localAddress
        )
    }

    /**
     * Decides what happens to a request that got a 401: `resend` sends it again with the current token,
     * `fail` gives up on this request only.
     *
     * - Parameter isRetry: the request was already moved from the LAN to the primary address
     * - Parameter afterRefresh: the request was already sent again with a new token
     */
    private static func handleUnauthorized(_ sent: SentRequest, isRetry: Bool, afterRefresh: Bool, resend: @escaping (_ isRetry: Bool) -> Void, fail: @escaping () -> Void) {
        if afterRefresh {
            // The primary server just issued this token, so a 401 from the LAN address means that whatever
            // answers there isn't our server. Stop using it instead of sending it credentials again.
            if !isRetry, giveUpLanAddress(sent, isOtherServer: true) {
                AbsLogger.error(message: "handleUnauthorized: The LAN address rejected a new token, using the primary address for \(sent.endpoint)")
                resend(true)
                return
            }
            // Refreshing again would loop, and a 401 right after a refresh must never log the user out
            AbsLogger.error(message: "handleUnauthorized: 401 again after a token refresh for \(sent.endpoint)")
            fail()
            return
        }

        // One server's new token must never be sent to another
        guard let config = Store.serverConfig, config.id == sent.configId else {
            AbsLogger.info(message: "handleUnauthorized: The active server changed, not refreshing for \(sent.endpoint)")
            fail()
            return
        }

        // A request sent with an old token can get its 401 back after a refresh already finished
        if sent.token != config.token, !config.token.isEmpty {
            AbsLogger.info(message: "handleUnauthorized: \(sent.endpoint) was sent with an older token, retrying with the current one")
            resend(isRetry)
            return
        }

        refreshTokens(for: config) { outcome in
            // The active server can also change while the refresh is running
            if outcome == .refreshed, Store.serverConfig?.id == sent.configId {
                resend(isRetry)
            } else {
                fail()
            }
        }
    }

    /// Starts a refresh, or waits for the one that is already running
    private static func refreshTokens(for config: ServerConnectionConfig, done: @escaping (RefreshOutcome) -> Void) {
        if isRefreshingToken {
            AbsLogger.info(message: "refreshTokens: Already refreshing, waiting for it")
            waitingForRefresh.append(done)
            return
        }

        let server = RefreshServer(id: config.id, name: config.name, address: config.address, customHeaders: Store.customHeaders ?? [:])
        guard let token = secureStorage.getRefreshToken(serverConnectionConfigId: server.id), !token.isEmpty else {
            // Fails the request without logging out, the web side decides what a missing token means
            AbsLogger.error(message: "refreshTokens: No refresh token available for server \(server.name)")
            done(.failed)
            return
        }

        AbsLogger.info(message: "refreshTokens: Refreshing auth tokens for server \(server.name)")
        isRefreshingToken = true
        waitingForRefresh = [done]
        sendRefresh(server, refreshToken: token)
    }

    /**
     * Always goes to the primary address, whatever route other requests use: another audiobookshelf server could
     * be answering on the LAN address, and would receive the refresh token. So the custom headers always go along.
     */
    private static func sendRefresh(_ server: RefreshServer, refreshToken: String, attempt: Int = 1, askedAgain: Bool = false) {
        var headers: HTTPHeaders = [
            "x-refresh-token": refreshToken,
            "Content-Type": "application/json"
        ]
        for (key, value) in server.customHeaders { headers.add(name: key, value: value) }

        AF.request("\(server.address)/auth/refresh", method: .post, headers: headers) { $0.timeoutInterval = 20 }
            .validate(statusCode: 200..<300)
            .responseDecodable(of: RefreshResponse.self) { response in
                let status = response.response?.statusCode

                if case .success(let reply) = response.result, let user = reply.user, !user.accessToken.isEmpty {
                    updateTokens(newAccessToken: user.accessToken, newRefreshToken: user.refreshToken ?? refreshToken, server: server)
                    finishRefresh(.refreshed, server: server)
                } else if status == 401 || status == 403 {
                    AbsLogger.error(message: "sendRefresh: Refresh request failed with status \(status ?? 0) for server \(server.name)")
                    waitForRotatedRefreshToken(server, used: refreshToken) { latest in
                        if let latest = latest, attempt < 2 {
                            AbsLogger.info(message: "sendRefresh: The refresh token was just replaced, retrying with the new one")
                            sendRefresh(server, refreshToken: latest, attempt: attempt + 1, askedAgain: askedAgain)
                        } else {
                            finishRefresh(.rejected, server: server)
                        }
                    }
                } else if status == nil, !askedAgain {
                    // The server may have replaced the refresh token while its reply was lost. It accepts the old
                    // one for a few more minutes and returns the new one, so ask once more with the same token.
                    AbsLogger.info(message: "sendRefresh: No reply, trying once more in 3 seconds")
                    DispatchQueue.main.asyncAfter(deadline: .now() + 3) {
                        sendRefresh(server, refreshToken: refreshToken, attempt: attempt, askedAgain: true)
                    }
                } else {
                    // On the LAN an expired CF session shows up here first
                    checkForStaleCfChallenge(statusCode: status, data: response.data)
                    AbsLogger.error(message: "sendRefresh: Refresh failed (status \(status ?? 0)) for server \(server.name), not logging out")
                    finishRefresh(.failed, server: server)
                }
            }
    }

    /**
     * The web side refreshes on its own and shares the stored refresh token. If it just did, the server refuses
     * the token used here while the new one is still being saved, so look for a changed token for 1.5 seconds.
     */
    private static func waitForRotatedRefreshToken(_ server: RefreshServer, used: String, looksLeft: Int = 6, done: @escaping (String?) -> Void) {
        if let latest = secureStorage.getRefreshToken(serverConnectionConfigId: server.id), !latest.isEmpty, latest != used {
            done(latest)
        } else if looksLeft > 1 {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.3) {
                waitForRotatedRefreshToken(server, used: used, looksLeft: looksLeft - 1, done: done)
            }
        } else {
            done(nil)
        }
    }

    /// Answers every request that waited for this refresh. A rejected session is ended once, not once per request.
    private static func finishRefresh(_ outcome: RefreshOutcome, server: RefreshServer) {
        let waiting = waitingForRefresh
        waitingForRefresh = []
        isRefreshingToken = false
        if outcome == .rejected { handleRefreshRejected(server) }
        waiting.forEach { $0(outcome) }
    }

    /**
     * Stores the new tokens for the server they belong to, which may no longer be the active one
     */
    private static func updateTokens(newAccessToken: String, newRefreshToken: String, server: RefreshServer) {
        // Update the refresh token in secure storage if it's new
        if newRefreshToken != secureStorage.getRefreshToken(serverConnectionConfigId: server.id) {
            let hasStored = secureStorage.storeRefreshToken(serverConnectionConfigId: server.id, refreshToken: newRefreshToken)
            AbsLogger.info(message: "updateTokens: Updated refresh token in secure storage. Stored=\(hasStored)")
        }

        Database.shared.updateServerConnectionConfigToken(id: server.id, newToken: newAccessToken)
        AbsLogger.info(message: "updateTokens: Successfully refreshed auth tokens for server \(server.name)")

        // Notify webview frontend about token refresh
        if Store.serverConfig?.id == server.id {
            AbsDatabase.tokenRefreshCallback?("onTokenRefresh", ["accessToken": newAccessToken])
        }
    }

    /**
     * Only for a refresh token the server refused. Ends the session of that server and tells the webview, unless
     * the user switched to another server in the meantime.
     */
    private static func handleRefreshRejected(_ server: RefreshServer) {
        AbsLogger.info(message: "handleRefreshRejected: Clearing the session for server \(server.name)")
        _ = secureStorage.removeRefreshToken(serverConnectionConfigId: server.id)
        guard Store.serverConfig?.id == server.id else { return }

        Store.serverConfig = nil
        Store.customHeaders = nil
        AbsDatabase.tokenRefreshCallback?("onTokenRefreshFailure", ["error": "Token refresh failed", "serverConnectionConfigId": server.id])
    }

    // MARK: - LAN fallback

    /// Stops using the LAN address if `sent` went there. True means the request is worth one retry on the primary.
    private static func giveUpLanAddress(_ sent: SentRequest, isOtherServer: Bool = false) -> Bool {
        guard sent.usedLan, let config = Store.serverConfig, config.id == sent.configId else { return false }
        EndpointResolver.shared.markUnhealthyAndFallback(config, isOtherServer: isOtherServer)
        return true
    }

    /// Mirrors ApiHandler.kt's makeRequest: no reply from the LAN address means using the primary address instead
    private static func fallbackFromLanIfNetworkError(_ error: AFError, _ sent: SentRequest) -> Bool {
        guard error.isSessionTaskError || error.isRequestAdaptationError || error.underlyingError is URLError else { return false }
        return giveUpLanAddress(sent)
    }

    // MARK: - Stale CF session detection

    /**
     * Mirrors ApiHandler.kt's makeRequest: a "successful" (2xx) response whose body is HTML
     * instead of the expected JSON/plain-text usually means a CF challenge/login page was
     * silently returned. AbsCfZeroTrust.checkSessionAndNotify() then tests the real session and
     * only tells JS when it has expired, so a genuine HTML error page is not a false positive.
     */
    /// Returns true when the "successful" 2xx body actually looks like a CF challenge/login
    /// page rather than real content — callers that only check HTTP success (no decode step
    /// to fail on unexpected HTML) must use this to avoid reporting a stale CF redirect as a
    /// real success.
    @discardableResult
    private static func checkForStaleCfChallenge(statusCode: Int?, data: Data?) -> Bool {
        guard let statusCode = statusCode, (200...299).contains(statusCode),
              let data = data, !data.isEmpty,
              let bodyString = String(data: data, encoding: .utf8) else { return false }
        let trimmed = bodyString.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard trimmed.hasPrefix("<!doctype") || trimmed.hasPrefix("<html") else { return false }

        AbsCfZeroTrust.checkSessionAndNotify()
        return true
    }

    // MARK: - Enhanced API Methods with Token Refresh

    // isRetry and afterRefresh are for these functions calling themselves again, see handleUnauthorized

    public static func getResourceWithTokenRefresh<T: Decodable>(endpoint: String, decodable: T.Type = T.self, isRetry: Bool = false, afterRefresh: Bool = false, callback: ((_ param: T?) -> Void)?) {
        guard let sent = prepareRequest(endpoint) else {
            callback?(nil)
            return
        }

        AF.request(sent.url, method: .get, headers: sent.headers, requestModifier: { $0.timeoutInterval = sent.timeout }).responseDecodable(of: decodable) { response in
            if response.response?.statusCode == 401 {
                handleUnauthorized(sent, isRetry: isRetry, afterRefresh: afterRefresh, resend: { isRetry in
                    getResourceWithTokenRefresh(endpoint: endpoint, decodable: decodable, isRetry: isRetry, afterRefresh: true, callback: callback)
                }, fail: { callback?(nil) })
                return
            }

            switch response.result {
            case .success(let obj):
                callback?(obj)
            case .failure(let error):
                checkForStaleCfChallenge(statusCode: response.response?.statusCode, data: response.data)
                if !isRetry, fallbackFromLanIfNetworkError(error, sent) {
                    AbsLogger.info(message: "getResourceWithTokenRefresh: LAN request failed, retrying on primary address")
                    getResourceWithTokenRefresh(endpoint: endpoint, decodable: decodable, isRetry: true, afterRefresh: afterRefresh, callback: callback)
                    return
                }
                AbsLogger.error(message: "api request to \(endpoint) failed")
                print(error)
                callback?(nil)
            }
        }
    }

    public static func postResourceWithTokenRefresh<T: Encodable, U: Decodable>(endpoint: String, parameters: T, decodable: U.Type = U.self, isRetry: Bool = false, afterRefresh: Bool = false, callback: ((_ param: U?) -> Void)?) {
        guard let sent = prepareRequest(endpoint) else {
            callback?(nil)
            return
        }

        AF.request(sent.url, method: .post, parameters: parameters, encoder: JSONParameterEncoder.default, headers: sent.headers, requestModifier: { $0.timeoutInterval = sent.timeout }).responseDecodable(of: decodable) { response in
            if response.response?.statusCode == 401 {
                handleUnauthorized(sent, isRetry: isRetry, afterRefresh: afterRefresh, resend: { isRetry in
                    postResourceWithTokenRefresh(endpoint: endpoint, parameters: parameters, decodable: decodable, isRetry: isRetry, afterRefresh: true, callback: callback)
                }, fail: { callback?(nil) })
                return
            }

            switch response.result {
            case .success(let obj):
                callback?(obj)
            case .failure(let error):
                checkForStaleCfChallenge(statusCode: response.response?.statusCode, data: response.data)
                if !isRetry, fallbackFromLanIfNetworkError(error, sent) {
                    AbsLogger.info(message: "postResourceWithTokenRefresh: LAN request failed, retrying on primary address")
                    postResourceWithTokenRefresh(endpoint: endpoint, parameters: parameters, decodable: decodable, isRetry: true, afterRefresh: afterRefresh, callback: callback)
                    return
                }
                AbsLogger.error(message: "api request to \(endpoint) failed")
                print(error)
                callback?(nil)
            }
        }
    }

    /**
     * POST request for endpoints that only return success/failure
     */
    public static func postResourceWithTokenRefresh<T: Encodable>(endpoint: String, parameters: T, callback: ((_ success: Bool) -> Void)?) {
        sendWithTokenRefresh(endpoint: endpoint, method: .post, parameters: parameters, callback: callback)
    }

    public static func patchResourceWithTokenRefresh<T: Encodable>(endpoint: String, parameters: T, callback: ((_ success: Bool) -> Void)?) {
        sendWithTokenRefresh(endpoint: endpoint, method: .patch, parameters: parameters, callback: callback)
    }

    private static func sendWithTokenRefresh<T: Encodable>(endpoint: String, method: HTTPMethod, parameters: T, isRetry: Bool = false, afterRefresh: Bool = false, callback: ((_ success: Bool) -> Void)?) {
        guard let sent = prepareRequest(endpoint) else {
            callback?(false)
            return
        }

        AF.request(sent.url, method: method, parameters: parameters, encoder: JSONParameterEncoder.default, headers: sent.headers, requestModifier: { $0.timeoutInterval = sent.timeout }).response { response in
            let statusCode = response.response?.statusCode
            if statusCode == 401 {
                handleUnauthorized(sent, isRetry: isRetry, afterRefresh: afterRefresh, resend: { isRetry in
                    sendWithTokenRefresh(endpoint: endpoint, method: method, parameters: parameters, isRetry: isRetry, afterRefresh: true, callback: callback)
                }, fail: { callback?(false) })
                return
            }

            switch response.result {
            case .success(_):
                // Alamofire calls any reply a success, but only a 2xx means the server took the data. Callers
                // delete or reset what they sent when they are told it was saved.
                guard let statusCode = statusCode, (200...299).contains(statusCode) else {
                    AbsLogger.error(message: "api request to \(endpoint) failed with status \(statusCode ?? 0)")
                    callback?(false)
                    return
                }
                // There is no decode step here to fail on a CF login page either
                callback?(!checkForStaleCfChallenge(statusCode: statusCode, data: response.data))
            case .failure(let error):
                if !isRetry, fallbackFromLanIfNetworkError(error, sent) {
                    AbsLogger.info(message: "sendWithTokenRefresh: LAN request failed, retrying on primary address")
                    sendWithTokenRefresh(endpoint: endpoint, method: method, parameters: parameters, isRetry: true, afterRefresh: afterRefresh, callback: callback)
                    return
                }
                AbsLogger.error(message: "api request to \(endpoint) failed")
                print(error)
                callback?(false)
            }
        }
    }

    // MARK: - API Functions
    
    public static func startPlaybackSession(libraryItemId: String, episodeId: String?, forceTranscode:Bool, callback: @escaping (_ param: PlaybackSession?) -> Void) {
        var endpoint = "api/items/\(libraryItemId)/play"
        if episodeId != nil {
            endpoint += "/\(episodeId!)"
        }
        
        var systemInfo = utsname()
        uname(&systemInfo)
        let modelCode = withUnsafePointer(to: &systemInfo.machine) {
            $0.withMemoryRebound(to: CChar.self, capacity: 1) {
                ptr in String.init(validatingUTF8: ptr)
            }
        }
        
        // Create an Encodable struct for the parameters
        let parameters = PlaybackSessionRequest(
            forceDirectPlay: !forceTranscode ? "1" : "",
            forceTranscode: forceTranscode ? "1" : "",
            mediaPlayer: "AVPlayer",
            deviceInfo: DeviceInfo(
                deviceId: UIDevice.current.identifierForVendor?.uuidString,
                manufacturer: "Apple",
                model: modelCode,
                clientVersion: Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String
            )
        )
        
        // Use the new token refresh-enabled method
        postResourceWithTokenRefresh(endpoint: endpoint, parameters: parameters, decodable: PlaybackSession.self) { session in
            guard let session = session else {
                AbsLogger.error(message: "startPlaybackSession: Failed to create playback session")
                callback(nil)
                return
            }
            
            // Set server connection info on the session
            session.serverConnectionConfigId = Store.serverConfig!.id
            session.serverAddress = Store.effectiveAddress
            // It arrives with the server's time, from here on the phone's clock counts. Nothing to send yet.
            let now = Date().timeIntervalSince1970 * 1000
            session.updatedAt = now
            session.serverUpdatedAt = now
            
            callback(session)
        }
    }
    
    /**
     * The server makes a transcode while it plays, and the player skips the parts that aren't there yet. So wait until the
     * minute from the current position on is there, but not longer than 20 seconds.
     */
    public static func waitForTranscode(_ session: PlaybackSession) async {
        guard let address = session.serverAddress, let contentUrl = session.audioTracks.first?.contentUrl,
              let playlistUrl = URL(string: "\(address)\(contentUrl)") else { return }
        let headers = baseHeaders(for: playlistUrl.absoluteString)
        let setTimeout: Session.RequestModifier = { $0.timeoutInterval = 10 }
        guard let playlist = try? await AF.request(playlistUrl, headers: headers, requestModifier: setTimeout).validate().serializingString().value else { return }

        // For each part the playlist has a line with its length, and then one with its name
        var parts: [String] = []
        var time = 0.0
        for line in playlist.split(whereSeparator: { $0.isNewline }) {
            if line.hasPrefix("#EXTINF:") {
                time += Double(line.dropFirst("#EXTINF:".count).prefix(while: { $0 != "," })) ?? 0
            } else if !line.hasPrefix("#"), time > session.currentTime, time < session.currentTime + 60 {
                parts.append(String(line))
            }
        }

        // One after the other, because the server starts over when it is asked for a part that is far ahead
        let start = Date()
        for part in parts {
            guard let url = URL(string: part, relativeTo: playlistUrl) else { return }
            while await AF.request(url, method: .head, headers: headers, requestModifier: setTimeout).serializingData().response.response?.statusCode == 404 {
                guard Date().timeIntervalSince(start) < 20 else { return }
                try? await Task.sleep(nanoseconds: 300_000_000)
            }
        }
    }

    public static func reportPlaybackProgress(report: PlaybackReport, sessionId: String) async -> Bool {
        return await withCheckedContinuation { continuation in
            postResourceWithTokenRefresh(endpoint: "api/session/\(sessionId)/sync", parameters: report) { success in
                continuation.resume(returning: success)
            }
        }
    }
    
    /// Tells the server that a stream is over. Otherwise it keeps the session open, and goes on making a transcode.
    public static func closePlaybackSession(_ sessionId: String) {
        postResourceWithTokenRefresh(endpoint: "api/session/\(sessionId)/close", parameters: [String: String]()) { (_: Bool) in }
    }

    public static func reportLocalPlaybackProgress(_ session: PlaybackSession) async -> Bool {
        return await withCheckedContinuation { continuation in
            let payload = PartialPlaybackSessionSyncPayload(from: session, includeDeviceInfo: true)
            postResourceWithTokenRefresh(endpoint: "api/session/local", parameters: payload) { success in
                continuation.resume(returning: success)
            }
        }
    }
    
    public static func reportAllLocalPlaybackSessions(_ sessions: [PlaybackSession]) async -> Bool {
        return await withCheckedContinuation { continuation in
            let payload = LocalPlaybackSessionSyncAllPayload(
                sessions: sessions.map { PartialPlaybackSessionSyncPayload(from: $0, includeDeviceInfo: false) },
                deviceInfo: sessions.first?.deviceInfo
            )
            postResourceWithTokenRefresh(endpoint: "api/session/local-all", parameters: payload) { success in
                continuation.resume(returning: success)
            }
        }
    }
    
    // Downloaded items start from local media progress, so without it they would start from the beginning
    // and then overwrite the server progress
    private static func createMissingLocalMediaProgress(localLibraryItems: [LocalLibraryItem], mediaProgress: MediaProgress) throws {
        guard let localLibraryItem = localLibraryItems.first(where: { $0.libraryItemId == mediaProgress.libraryItemId }) else { return }
        let episode = localLibraryItem.getPodcastEpisode(episodeId: mediaProgress.episodeId)
        if (localLibraryItem.isPodcast && episode == nil) { return }

        let localMediaProgress = LocalMediaProgress(localLibraryItem: localLibraryItem, episode: episode, progress: mediaProgress)
        let realm = try Realm()
        let isCreated = try realm.write { () -> Bool in
            // Playback can have saved local media progress by now, and the download can have been deleted
            guard realm.object(ofType: LocalMediaProgress.self, forPrimaryKey: localMediaProgress.id) == nil,
                  realm.object(ofType: LocalLibraryItem.self, forPrimaryKey: localLibraryItem.id) != nil else { return false }
            realm.add(localMediaProgress)
            return true
        }
        if (isCreated) {
            AbsLogger.info(message: "syncLocalSessionsWithServer: Created local media progress \(localMediaProgress.id) from server media progress (currentTime=\(mediaProgress.currentTime))")
        }
    }

    public static func syncLocalSessionsWithServer(isFirstSync: Bool) async {
        guard let serverId = Store.serverConfig?.id else { return }
        do {
            // Sync server progress with local media progress. A downloaded item has none until it is played on this device
            if (!Database.shared.getLocalLibraryItems().contains { $0.serverConnectionConfigId == serverId }) {
                AbsLogger.info(message: "syncLocalSessionsWithServer: No local progress to sync")
            } else if let currentUser = await ApiClient.getCurrentUser() {
                // Read after the server has answered, playback can have saved a newer position in the meantime
                let localLibraryItems = Database.shared.getLocalLibraryItems().filter {
                    $0.serverConnectionConfigId == serverId
                }.map { $0.freeze() }
                let localMediaProgressList = Database.shared.getAllLocalMediaProgress().filter {
                    $0.serverConnectionConfigId == serverId
                }.map { $0.freeze() }
                AbsLogger.info(message: "syncLocalSessionsWithServer: Found \(localMediaProgressList.count) local media progress for server")

                try currentUser.mediaProgress.forEach { mediaProgress in
                    let localMediaProgress = localMediaProgressList.first { lmp in
                        if (lmp.episodeId != nil) {
                            return lmp.episodeId == mediaProgress.episodeId
                        } else {
                            return lmp.libraryItemId == mediaProgress.libraryItemId
                        }
                    }
                    if (localMediaProgress != nil && mediaProgress.lastUpdate > localMediaProgress!.lastUpdate) {
                        AbsLogger.info(message: "syncLocalSessionsWithServer: Updating local media progress \(localMediaProgress!.id) with server media progress")
                        if let localMediaProgress = localMediaProgress?.thaw() {
                            try localMediaProgress.updateFromServerMediaProgress(mediaProgress)
                        }
                    } else if (localMediaProgress != nil) {
                        AbsLogger.info(message: "syncLocalSessionsWithServer: Local progress for \(localMediaProgress!.id) is more recent then server progress")
                    } else {
                        try createMissingLocalMediaProgress(localLibraryItems: localLibraryItems, mediaProgress: mediaProgress)
                    }
                }
            } else {
                // Saved sessions are still sent below, same as in AbsDatabase.kt
                AbsLogger.error(message: "syncLocalSessionsWithServer: Failed to load user from server")
            }
            
            // Send saved playback sessions to server and remove them from db
            let playbackSessions = Database.shared.getAllPlaybackSessions().filter {
                $0.serverConnectionConfigId == serverId
            }.map { $0.freeze() }
            AbsLogger.info(message: "syncLocalSessionsWithServer: Found \(playbackSessions.count) playback sessions for server (first sync: \(isFirstSync))")

            // The active session is open in the player, which keeps saving in it, so that one must stay
            for session in playbackSessions where session.isActiveSession {
                await PlayerProgress.shared.send(session, rateLimit: false)
            }

            let closedSessions = playbackSessions.filter { !$0.isActiveSession }
            let unsentSessions = closedSessions.filter { $0.hasUnsentChanges }
            var success = true
            if (!unsentSessions.isEmpty) { success = await ApiClient.reportAllLocalPlaybackSessions(unsentSessions) }
            if (success) {
                // Remove sessions from db
                try closedSessions.forEach { session in
                    AbsLogger.info(message: "syncLocalSessionsWithServer: Handling \(session.displayTitle ?? "") (\(session.id))")
                    try session.thaw()?.delete()
                }
            }
        } catch {
            debugPrint(error)
            return
        }
    }
    
    public static func updateMediaProgress<T:Encodable>(libraryItemId: String, episodeId: String?, payload: T, callback: @escaping () -> Void) {
        AbsLogger.info(message: "updateMediaProgress \(libraryItemId) \(episodeId ?? "NIL") \(payload)")
        let endpoint = episodeId?.isEmpty ?? true ? "api/me/progress/\(libraryItemId)" : "api/me/progress/\(libraryItemId)/\(episodeId ?? "")"
        patchResourceWithTokenRefresh(endpoint: endpoint, parameters: payload) { _ in
            callback()
        }
    }
    
    public static func getMediaProgress(libraryItemId: String, episodeId: String?) async -> MediaProgress? {
        AbsLogger.info(message: "getMediaProgress \(libraryItemId) \(episodeId ?? "NIL")")
        let endpoint = episodeId?.isEmpty ?? true ? "api/me/progress/\(libraryItemId)" : "api/me/progress/\(libraryItemId)/\(episodeId ?? "")"
        return await withCheckedContinuation { continuation in
            getResourceWithTokenRefresh(endpoint: endpoint, decodable: MediaProgress.self) { result in
                continuation.resume(returning: result)
            }
        }
    }
    
    public static func getCurrentUser() async -> User? {
        AbsLogger.info(message: "getCurrentUser")
        return await withCheckedContinuation { continuation in
            getResourceWithTokenRefresh(endpoint: "api/me", decodable: User.self) { result in
                continuation.resume(returning: result)
            }
        }
    }
    
    // MARK: - Next book in a series

    private struct SeriesOfItem: Decodable {
        let id: String
        // Like parseFloat() in AudioPlayer.vue: "2.5" and "2 of 3" have a number, "" and "prequel" don't
        let number: Double?

        private enum CodingKeys: String, CodingKey { case id, sequence }

        init(from decoder: Decoder) throws {
            let values = try decoder.container(keyedBy: CodingKeys.self)
            id = try values.decode(String.self, forKey: .id)
            number = (try? values.decode(String.self, forKey: .sequence)).flatMap { Scanner(string: $0).scanDouble() }
        }
    }

    private struct ItemInSeries: Decodable {
        let id: String
        let libraryId: String?
        let series: SeriesOfItem?
        let hasAudio: Bool

        private enum CodingKeys: String, CodingKey { case id, libraryId, media }
        private enum MediaKeys: String, CodingKey { case metadata, numTracks }
        private enum MetadataKeys: String, CodingKey { case series }

        init(from decoder: Decoder) throws {
            let values = try decoder.container(keyedBy: CodingKeys.self)
            id = try values.decode(String.self, forKey: .id)
            libraryId = try? values.decode(String.self, forKey: .libraryId)
            let media = try values.nestedContainer(keyedBy: MediaKeys.self, forKey: .media)
            hasAudio = ((try? media.decode(Int.self, forKey: .numTracks)) ?? 0) > 0
            let metadata = try media.nestedContainer(keyedBy: MetadataKeys.self, forKey: .metadata)
            // All its series for a single item, only the one that was asked for in a list
            series = (try? metadata.decode([SeriesOfItem].self, forKey: .series))?.first ?? (try? metadata.decode(SeriesOfItem.self, forKey: .series))
        }
    }

    private struct ItemList: Decodable {
        let results: [ItemInSeries]
    }

    private static func getResource<T: Decodable>(_ endpoint: String, as type: T.Type) async -> T? {
        return await withCheckedContinuation { continuation in
            getResourceWithTokenRefresh(endpoint: endpoint, decodable: type) { continuation.resume(returning: $0) }
        }
    }

    /// The id of the next book of the series that has audio and isn't finished. Port of checkAutoplayNext() in AudioPlayer.vue.
    public static func getNextInSeries(after libraryItemId: String) async -> String? {
        guard let item = await getResource("api/items/\(libraryItemId)", as: ItemInSeries.self), let series = item.series, let libraryId = item.libraryId,
              let seriesFilter = Data(series.id.utf8).base64EncodedString().addingPercentEncoding(withAllowedCharacters: .alphanumerics),
              let books = await getResource("api/libraries/\(libraryId)/items?filter=series.\(seriesFilter)&limit=300", as: ItemList.self)?.results else { return nil }

        // Without any numbers the order of the server is the order of the series
        let numbered = books.filter { $0.series?.number != nil }
        let ordered = numbered.isEmpty ? books : numbered.sorted { ($0.series?.number ?? 0) < ($1.series?.number ?? 0) }

        var booksAfter = ordered
        if let index = ordered.firstIndex(where: { $0.id == libraryItemId }) {
            booksAfter = Array(ordered[(index + 1)...])
        } else if let number = series.number {
            booksAfter = ordered.filter { $0.series?.number.map { $0 > number } ?? false }
        }

        guard let user = await getCurrentUser() else { return nil }
        let finished = Set(user.mediaProgress.filter { $0.isFinished }.map { $0.libraryItemId })
        return booksAfter.first { $0.hasAudio && !finished.contains($0.id) }?.id
    }

    public static func getLibraryItemWithProgress(libraryItemId: String, episodeId: String?, callback: @escaping (_ param: LibraryItem?) -> Void) {
        var endpoint = "api/items/\(libraryItemId)?expanded=1&include=progress"
        if episodeId != nil {
            endpoint += "&episodeId=\(episodeId!)"
        }

        getResourceWithTokenRefresh(endpoint: endpoint, decodable: LibraryItem.self) { obj in
            callback(obj)
        }
    }
    
    public static func pingServer() async -> Bool {
        var status = true
        AF.request("\(Store.effectiveAddress)/ping", method: .get).responseDecodable(of: PingResponsePayload.self) { response in
            switch response.result {
                case .success:
                    status = true
                case .failure:
                    status = false
            }
        }
        return status
    }
}

struct LocalMediaProgressSyncPayload: Codable {
    var localMediaProgress: [LocalMediaProgress]
}

struct PingResponsePayload: Codable {
    var success: Bool
}

struct MediaProgressSyncResponsePayload: Decodable {
    var numServerProgressUpdates: Int?
    var localProgressUpdates: [LocalMediaProgress]?
    
    private enum CodingKeys : String, CodingKey {
        case numServerProgressUpdates, localProgressUpdates
    }
    
    init(from decoder: Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        numServerProgressUpdates = try? values.intOrStringDecoder(key: .numServerProgressUpdates)
        localProgressUpdates = try? values.decode([LocalMediaProgress].self, forKey: .localProgressUpdates)
    }
}

struct LocalMediaProgressSyncResultsPayload: Codable {
    var numLocalMediaProgressForServer: Int?
    var numServerProgressUpdates: Int?
    var numLocalProgressUpdates: Int?
}

struct PartialPlaybackSessionSyncPayload: Encodable {
    let id: String
    let userId: String?
    let libraryItemId: String?
    let episodeId: String?
    let mediaType: String
    let displayTitle: String?
    let displayAuthor: String?
    let duration: Double
    let playMethod: Int
    let startedAt: Double?
    let updatedAt: Double?
    let timeListening: Double
    let currentTime: Double
    let mediaPlayer: String
    let deviceInfo: [String: String?]?

    init(from session: PlaybackSession, includeDeviceInfo: Bool) {
        id = session.id
        userId = session.userId
        libraryItemId = session.libraryItemId
        episodeId = session.episodeId
        mediaType = session.mediaType
        displayTitle = session.displayTitle
        displayAuthor = session.displayAuthor
        duration = session.duration
        playMethod = session.playMethod
        startedAt = session.startedAt
        updatedAt = session.updatedAt
        timeListening = session.timeListening
        currentTime = session.currentTime
        mediaPlayer = session.mediaPlayer
        deviceInfo = includeDeviceInfo ? session.deviceInfo : nil
    }
}

struct LocalPlaybackSessionSyncAllPayload: Encodable {
    var sessions: [PartialPlaybackSessionSyncPayload]
    var deviceInfo: [String: String?]?
}

struct Connectivity {
  static private let sharedInstance = NetworkReachabilityManager()!
  static var isConnectedToInternet:Bool {
      return self.sharedInstance.isReachable
    }
}

// MARK: - Response Models

struct RefreshResponse: Decodable {
    let user: RefreshUser?
}

struct RefreshUser: Decodable {
    let accessToken: String
    let refreshToken: String?
}

struct PlaybackSessionRequest: Encodable {
    let forceDirectPlay: String
    let forceTranscode: String
    let mediaPlayer: String
    let deviceInfo: DeviceInfo
}

struct DeviceInfo: Encodable {
    let deviceId: String?
    let manufacturer: String
    let model: String?
    let clientVersion: String?
}
