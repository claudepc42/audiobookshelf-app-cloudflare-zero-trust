//
//  EndpointResolver.swift
//  App
//
//  Swift port of android/.../device/EndpointResolver.kt — probes a server's LAN
//  address and falls back to its primary address when the LAN address is
//  unreachable or doesn't look like an audiobookshelf server.
//

import Foundation
import Network
import RealmSwift
import UIKit

class EndpointResolver {
    static let shared = EndpointResolver()

    /// Posted when native requests move from one address to the other
    static let routeChanged = Notification.Name("EndpointResolver.routeChanged")

    private static let probeTimeout: TimeInterval = 1
    private static let retryProbeTimeout: TimeInterval = 4

    // A check this soon after the last one for the same server reuses its result. Config saves, network changes
    // and the app returning to the foreground all ask for one, so they often arrive in bunches.
    private static let reuseTime: TimeInterval = 3
    private static let secondLookAfter: TimeInterval = 30

    /// A server's addresses as plain values, because a live Realm object can't be kept while waiting for a probe
    private struct Server {
        let primary: String
        let lan: String? // nil if none is set
        let key: String

        init?(_ config: ServerConnectionConfig?) {
            guard let config = config else { return nil }
            primary = config.address
            lan = config.localAddress?.isEmpty == false ? config.localAddress : nil
            key = "\(config.id)|\(config.address)|\(config.localAddress ?? "")"
        }
    }

    private struct State {
        // The result of the last check. It only applies to the server and addresses it was made for: the active server
        // can change without a check, and its LAN address must never receive the credentials of another one.
        var address = ""
        var key = ""
        var checkedAt = Date.distantPast

        // Without any network, no answer from the LAN says nothing about the LAN
        var isOnline = true
        var isCellular = false
        // Mobile data, a hotspot or Low Data Mode
        var isMetered = false
        // Goes up with every network change. A check that was running meanwhile says nothing about the new network.
        var network = 0
        // The server and the network on which the LAN address turned out to be somebody else's
        var distrusted = (key: "", network: -1)

        // When native requests last went out on each route, for a server with a LAN address (nil = not since the app
        // started). The shield in the top bar shows when Cloudflare is used while the LAN is available.
        var lastPrimaryUse: Date?
        var lastLanUse: Date?
    }

    private var state = State()
    private let stateLock = NSLock()

    // Checks run one at a time and in order. Network changes have their own queue, so they don't wait for a running check.
    private let checkQueue = DispatchQueue(label: "EndpointResolver.check", qos: .userInitiated)
    private let monitorQueue = DispatchQueue(label: "EndpointResolver.monitor", qos: .userInitiated)
    private let monitor = NWPathMonitor()

    /// Starts following network changes. Called once at launch, when the database is set up.
    func start() {
        monitor.pathUpdateHandler = { [weak self] path in
            // With a VPN (.other) mobile data may well reach the LAN
            let isCellular = path.usesInterfaceType(.cellular) && ![.wifi, .wiredEthernet, .other].contains(where: path.usesInterfaceType)
            self?.onNetworkChanged(isOnline: path.status == .satisfied, isCellular: isCellular, isMetered: path.isExpensive || path.isConstrained)
        }
        monitor.start(queue: monitorQueue)

        // The first time iOS asks for permission to use the local network, and the check that made it ask fails.
        // The app becomes active again when that question is answered.
        NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: nil) { [weak self] _ in
            guard let self = self, let config = Store.serverConfig, Server(config)?.lan != nil, !self.isUsingLan(config) else { return }
            self.resolve(force: true)
        }
    }

    // MARK: - Network

    var isOnline: Bool {
        stateLock.lock()
        defer { stateLock.unlock() }
        return state.isOnline
    }

    var isCellular: Bool {
        stateLock.lock()
        defer { stateLock.unlock() }
        return state.isCellular
    }

    var isMetered: Bool {
        stateLock.lock()
        defer { stateLock.unlock() }
        return state.isMetered
    }

    // MARK: - Current route

    /**
     * The address native code should use for `config`: the LAN address only if that's what was found for
     * this same server, otherwise its primary address.
     */
    func addressFor(_ config: ServerConnectionConfig?) -> String {
        return Server(config).map(address(of:)) ?? ""
    }

    private func address(of server: Server) -> String {
        stateLock.lock()
        defer { stateLock.unlock() }
        return state.key == server.key ? state.address : server.primary
    }

    func isUsingLan(_ config: ServerConnectionConfig?) -> Bool {
        guard let server = Server(config), let lan = server.lan else { return false }
        return address(of: server) == lan
    }

    /// True if nothing has been resolved yet for this server's current addresses
    func needsResolve(_ config: ServerConnectionConfig?) -> Bool {
        guard let server = Server(config) else { return false }
        stateLock.lock()
        defer { stateLock.unlock() }
        return state.key != server.key
    }

    /// True if `url` is on an address of this server that is no longer in use: its LAN address, away from home
    func isLeftBehind(_ config: ServerConnectionConfig?, url: String) -> Bool {
        guard let server = Server(config) else { return false }
        return !isOn(address(of: server), url) && !isOn(server.primary, url)
    }

    /// Records that a request to `url` was sent for `config` (see lastPrimaryUse)
    func noteUse(_ config: ServerConnectionConfig?, url: String) {
        guard let server = Server(config), let lan = server.lan else { return }
        stateLock.lock()
        defer { stateLock.unlock() }
        if isOn(lan, url) {
            state.lastLanUse = Date()
        } else if isOn(server.primary, url) {
            state.lastPrimaryUse = Date()
        }
    }

    /// Which route native requests are using, and how many ms ago one last went out on each (-1 = not since the app started)
    func routeStatus(_ config: ServerConnectionConfig?) -> [String: Any] {
        stateLock.lock()
        let (primaryUse, lanUse) = (state.lastPrimaryUse, state.lastLanUse)
        stateLock.unlock()
        func msAgo(_ date: Date?) -> Int { date.map { max(0, Int(Date().timeIntervalSince($0) * 1000)) } ?? -1 }
        return [
            "lanConfigured": Server(config)?.lan != nil,
            "usingLan": isUsingLan(config),
            "primaryUsedMsAgo": msAgo(primaryUse),
            "lanUsedMsAgo": msAgo(lanUse)
        ]
    }

    /// True if `url` is on the server at `base`: compared up to the end of the address, so ":1" never matches ":13379"
    private func isOn(_ base: String, _ url: String) -> Bool {
        var base = base
        while base.hasSuffix("/") { base.removeLast() }
        return url == base || url.hasPrefix("\(base)/") || url.hasPrefix("\(base)?")
    }

    // MARK: - Changing the route

    /**
     * Finds the best address for the active server: the LAN address if it answers like an audiobookshelf server,
     * otherwise the primary one. Runs in the background and calls `done` when that is known.
     *
     * - Parameter force: Always check, also right after another check. For when something has changed.
     */
    func resolve(force: Bool = false, timeout: TimeInterval = EndpointResolver.probeTimeout, done: (() -> Void)? = nil) {
        checkQueue.async {
            self.check(force: force, timeout: timeout)
            done?()
        }
    }

    private func check(force: Bool, timeout: TimeInterval) {
        guard let server = activeServer() else { return }

        stateLock.lock()
        let before = state
        stateLock.unlock()
        guard before.isOnline else { return }
        if !force, before.key == server.key, Date().timeIntervalSince(before.checkedAt) < Self.reuseTime { return }

        var address = server.primary
        if let lan = server.lan, before.distrusted != (server.key, before.network) {
            var isReachable = probe(address: lan, timeout: timeout)
            // One missed quick check is not enough to leave a LAN that was working: a busy connection (a big download,
            // a streaming buffer) can answer slower. Only if it was in use, so a start away from home stays fast.
            if !isReachable, before.key == server.key, before.address == lan, isStillOnNetwork(before.network) {
                isReachable = probe(address: lan, timeout: Self.retryProbeTimeout)
            }
            if isReachable { address = lan }
        }
        setRoute(server, address, network: before.network)
    }

    /**
     * Stops using the LAN address, until a check finds it again.
     *
     * - Parameter isOtherServer: It refused a login that is valid, so it's not this server that answers there. A check can't
     *   tell, and would send that server the login again. So not before the network changes.
     */
    func markUnhealthyAndFallback(_ config: ServerConnectionConfig?, isOtherServer: Bool = false) {
        guard let server = Server(config) else { return }
        if isOtherServer {
            stateLock.lock()
            state.distrusted = (server.key, state.network)
            stateLock.unlock()
        }
        leaveLan(server)
        // One slow answer, like from a disk that has to wake up, shouldn't send everything through Cloudflare from now on
        checkQueue.asyncAfter(deadline: .now() + Self.secondLookAfter) { self.check(force: true, timeout: Self.probeTimeout) }
    }

    private func leaveLan(_ server: Server) {
        stateLock.lock()
        let isOnline = state.isOnline
        stateLock.unlock()
        if isOnline, address(of: server) != server.primary { setRoute(server, server.primary) }
    }

    /**
     * Called for every change of network, also in the background where the web part is asleep. Mobile data can't reach a
     * home LAN, so that switches to the primary address at once without a probe. Anything else is checked again.
     */
    func onNetworkChanged(isOnline: Bool, isCellular: Bool, isMetered: Bool) {
        stateLock.lock()
        state.isOnline = isOnline
        state.isCellular = isCellular
        state.isMetered = isMetered
        state.network += 1
        stateLock.unlock()
        guard isOnline else { return }

        if !isCellular {
            resolve(force: true)
        } else if let server = activeServer() {
            leaveLan(server)
        }
    }

    /// For the queues in here: their threads can still have a view of the database from before the latest change
    private func activeServer() -> Server? {
        let realm = try? Realm()
        realm?.refresh()
        return Server(Store.serverConfig)
    }

    private func isStillOnNetwork(_ network: Int) -> Bool {
        stateLock.lock()
        defer { stateLock.unlock() }
        return state.network == network
    }

    /// - Parameter network: Only applies if the network hasn't changed since then
    private func setRoute(_ server: Server, _ address: String, network: Int? = nil) {
        stateLock.lock()
        guard network == nil || network == state.network else {
            stateLock.unlock()
            return
        }
        let hasChanged = state.key != server.key || state.address != address
        state.address = address
        state.key = server.key
        state.checkedAt = Date()
        stateLock.unlock()

        guard hasChanged, server.lan != nil else { return }
        // Without the address itself, because logs get shared
        AbsLogger.info(message: "EndpointResolver: Native requests now use the \(address == server.lan ? "LAN address" : "primary address (LAN not reachable or not verified)")")
        NotificationCenter.default.post(name: Self.routeChanged, object: nil)
    }

    // MARK: - Probe

    // Redirects are not followed: a redirect target is never itself proof of "this is your ABS server".
    // Nothing is cached: an old answer would hide that the LAN is gone.
    private let probeSession: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.urlCache = nil
        config.requestCachePolicy = .reloadIgnoringLocalCacheData
        return URLSession(configuration: config, delegate: NoRedirectDelegate(), delegateQueue: nil)
    }()

    /**
     * Returns true only if the address responds to GET /status within the probe
     * timeout AND the response body is shaped like an audiobookshelf /status
     * response (isInit: Bool, language: String, authMethods: Array).
     *
     * This is a liveness+identity check, not an authentication check — /status is
     * unauthenticated on every ABS server by design, so this deliberately does not
     * send any token or cookie. See EndpointResolver.kt for the full threat-model note.
     */
    private func probe(address: String, timeout: TimeInterval) -> Bool {
        guard let url = URL(string: "\(address)/status") else { return false }
        var request = URLRequest(url: url, timeoutInterval: timeout)
        request.httpMethod = "GET"

        let sem = DispatchSemaphore(value: 0)
        var looksLikeAbs = false

        let task = probeSession.dataTask(with: request) { data, response, error in
            defer { sem.signal() }
            guard error == nil,
                  let http = response as? HTTPURLResponse,
                  (200...299).contains(http.statusCode),
                  let data = data, !data.isEmpty,
                  let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                return
            }
            let hasIsInit = (json["isInit"] as? Bool) != nil
            let hasLanguage = (json["language"] as? String) != nil
            let hasAuthMethods = (json["authMethods"] as? [Any]) != nil
            looksLikeAbs = hasIsInit && hasLanguage && hasAuthMethods
        }
        task.resume()

        if sem.wait(timeout: .now() + timeout + 0.2) == .timedOut {
            task.cancel()
            return false
        }
        return looksLikeAbs
    }
}
