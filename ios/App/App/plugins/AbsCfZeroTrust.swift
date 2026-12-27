//
//  AbsCfZeroTrust.swift
//  App
//

import Foundation
import UIKit
import WebKit
import Capacitor

@objc(AbsCfZeroTrust)
public class AbsCfZeroTrust: CAPPlugin, CAPBridgedPlugin {
    public var identifier = "AbsCfZeroTrustPlugin"
    public var jsName = "AbsCfZeroTrust"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "probeCfChallenge", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "openCfWebView", returnType: CAPPluginReturnPromise)
    ]

    static var instance: AbsCfZeroTrust?

    public override func load() {
        AbsCfZeroTrust.instance = self
    }

    static func notifyCfSessionExpired() {
        instance?.notifyListeners("cfSessionExpired", data: [:], retainUntilConsumed: true)
    }

    // MARK: - Session check (port of the companion object in AbsCfZeroTrust.kt)

    // One session for every probe, redirects not followed. It keeps and adds no cookies of its own, so a
    // probe sends exactly the cookies it is given. It must not cache either: a stored answer from a probe
    // with a valid cookie would be reused for the one without, and hide that the path is protected.
    private static let probeSession: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 4
        config.timeoutIntervalForResource = 8
        config.urlCache = nil
        config.requestCachePolicy = .reloadIgnoringLocalCacheData
        config.httpShouldSetCookies = false
        config.httpCookieAcceptPolicy = .never
        return URLSession(configuration: config, delegate: NoRedirectDelegate(), delegateQueue: nil)
    }()

    // CF Zero Trust only protects specific paths. Probe media paths first (/hls/, /s/)
    // since those are what CF guards in a typical ABS setup, then fall back to /status.
    private static let probePaths = ["/hls/", "/s/", "/status"]

    private static let cfCheckLock = NSLock()
    private static var cfCheckInFlight = false

    enum CookieState { case valid, stale, unknown }

    /// The same test the JS side uses to decide a connection went through Cloudflare. iOS saves no isSsoAuth
    /// flag of its own: convertServerConnectionConfigToJSON derives it from the Cookie header.
    static func isCfConnection() -> Bool {
        return !(Store.customHeaders?["Cookie"] ?? "").isEmpty
    }

    /// True if `path` on the server answers with a redirect to Cloudflare Access. Nil on a network error.
    /// Blocks the calling thread, so only call it from a background queue.
    private static func redirectsToCf(serverAddress: String, path: String, cookies: String) -> Bool? {
        guard let url = URL(string: "\(serverAddress)\(path)") else { return nil }
        var request = URLRequest(url: url)
        request.httpMethod = "HEAD"
        // Without this URLSession can override or drop a Cookie header that was set by hand
        request.httpShouldHandleCookies = false
        if !cookies.isEmpty { request.setValue(cookies, forHTTPHeaderField: "Cookie") }

        let sem = DispatchSemaphore(value: 0)
        var redirected: Bool?
        probeSession.dataTask(with: request) { _, response, _ in
            if let http = response as? HTTPURLResponse {
                let location = http.value(forHTTPHeaderField: "Location") ?? ""
                let host = URL(string: location)?.host ?? ""
                redirected = (300...399).contains(http.statusCode) && (host == "cloudflareaccess.com" || host.hasSuffix(".cloudflareaccess.com"))
            }
            sem.signal()
        }.resume()
        sem.wait()
        return redirected
    }

    /// Finds a path that Cloudflare Access protects, i.e. one that redirects an unauthenticated request to the
    /// CF login. Returns nil if none does, or if the server couldn't be reached.
    private static func findCfProtectedPath(serverAddress: String) -> String? {
        for path in probePaths {
            // The server can't be reached; the remaining paths would only repeat the timeout
            guard let redirected = redirectsToCf(serverAddress: serverAddress, path: path, cookies: "") else { return nil }
            if redirected { return path }
        }
        return nil
    }

    /// Tests `cookies` against the path that was found to be protected
    private static func checkCookies(serverAddress: String, path: String, cookies: String) -> CookieState {
        if cookies.isEmpty { return .stale }
        switch redirectsToCf(serverAddress: serverAddress, path: path, cookies: cookies) {
        case .some(true): return .stale
        case .some(false): return .valid
        case .none: return .unknown // a timeout says nothing about the cookie
        }
    }

    /// Called by native code that got a CF-looking failure (an HTML reply, a failed download, a stream error).
    /// Looks at the real session of the saved primary address, off the calling thread, one check at a time, and
    /// tells JS only if the session really is stale. JS opens the login window without checking again.
    static func checkSessionAndNotify() {
        // No CF session to go stale on a connection that never went through CF
        guard isCfConnection(), let address = Store.serverConfig?.address, !address.isEmpty else { return }
        let cookies = Store.customHeaders?["Cookie"] ?? ""

        cfCheckLock.lock()
        let alreadyRunning = cfCheckInFlight
        cfCheckInFlight = true
        cfCheckLock.unlock()
        if alreadyRunning { return }

        DispatchQueue.global(qos: .utility).async {
            // The primary address, not whatever route (LAN or primary) the failing request used
            if let path = findCfProtectedPath(serverAddress: address),
               checkCookies(serverAddress: address, path: path, cookies: cookies) == .stale {
                AbsLogger.info(message: "AbsCfZeroTrust: CF session is stale, notifying JS")
                notifyCfSessionExpired()
            }
            cfCheckLock.lock()
            cfCheckInFlight = false
            cfCheckLock.unlock()
        }
    }

    @objc func probeCfChallenge(_ call: CAPPluginCall) {
        guard let serverAddress = call.getString("serverAddress") else {
            call.reject("serverAddress is required")
            return
        }
        let existingCookies = call.getString("cookies") ?? ""

        DispatchQueue.global(qos: .userInitiated).async {
            let protectedPath = Self.findCfProtectedPath(serverAddress: serverAddress)
            let cookieState = protectedPath.map { Self.checkCookies(serverAddress: serverAddress, path: $0, cookies: existingCookies) } ?? .stale
            call.resolve([
                "isCfProtected": protectedPath != nil,
                "cookiesValid": cookieState == .valid,
                // The check itself failed (timeout, no signal): callers keep the saved cookie and skip the login
                "cookiesUnknown": cookieState == .unknown
            ])
        }
    }

    @objc func openCfWebView(_ call: CAPPluginCall) {
        guard let serverAddress = call.getString("serverAddress") else {
            call.reject("serverAddress is required")
            return
        }
        guard let serverUrl = URL(string: serverAddress),
              let serverHost = serverUrl.host, !serverHost.isEmpty else {
            call.reject("Invalid serverAddress")
            return
        }

        DispatchQueue.main.async {
            let vc = CfWebViewController(serverAddress: serverAddress, serverHost: serverHost, call: call)
            self.bridge?.viewController?.present(vc, animated: true)
        }
    }
}

// URLSessionTaskDelegate that stops redirects so we can read the Location header.
// Not private — EndpointResolver.swift reuses this for its own no-redirect LAN probe.
class NoRedirectDelegate: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

// Full-screen view controller that hosts a WKWebView for CF authentication.
class CfWebViewController: UIViewController, WKNavigationDelegate {
    private let serverAddress: String
    private let serverHost: String
    private let call: CAPPluginCall
    private var resolved = false
    private var webView: WKWebView!
    private var urlLabel: UILabel!

    init(serverAddress: String, serverHost: String, call: CAPPluginCall) {
        self.serverAddress = serverAddress
        self.serverHost = serverHost
        self.call = call
        super.init(nibName: nil, bundle: nil)
        modalPresentationStyle = .fullScreen
    }

    required init?(coder: NSCoder) { fatalError() }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black

        let headerBar = UIView()
        headerBar.backgroundColor = UIColor(white: 0.07, alpha: 1)
        headerBar.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(headerBar)

        urlLabel = UILabel()
        urlLabel.text = serverHost
        urlLabel.textColor = UIColor(white: 0.67, alpha: 1)
        urlLabel.font = UIFont.systemFont(ofSize: 12)
        urlLabel.translatesAutoresizingMaskIntoConstraints = false
        headerBar.addSubview(urlLabel)

        let cancelButton = UIButton(type: .system)
        cancelButton.setTitle("Cancel", for: .normal)
        cancelButton.titleLabel?.font = UIFont.systemFont(ofSize: 12)
        cancelButton.translatesAutoresizingMaskIntoConstraints = false
        cancelButton.addTarget(self, action: #selector(cancelTapped), for: .touchUpInside)
        headerBar.addSubview(cancelButton)

        let webConfig = WKWebViewConfiguration()
        webConfig.websiteDataStore = WKWebsiteDataStore.default()
        webView = WKWebView(frame: .zero, configuration: webConfig)
        webView.navigationDelegate = self
        webView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(webView)

        let safe = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            headerBar.topAnchor.constraint(equalTo: safe.topAnchor),
            headerBar.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            headerBar.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            headerBar.heightAnchor.constraint(equalToConstant: 44),

            urlLabel.leadingAnchor.constraint(equalTo: headerBar.leadingAnchor, constant: 16),
            urlLabel.centerYAnchor.constraint(equalTo: headerBar.centerYAnchor),
            urlLabel.trailingAnchor.constraint(lessThanOrEqualTo: cancelButton.leadingAnchor, constant: -8),

            cancelButton.trailingAnchor.constraint(equalTo: headerBar.trailingAnchor, constant: -16),
            cancelButton.centerYAnchor.constraint(equalTo: headerBar.centerYAnchor),

            webView.topAnchor.constraint(equalTo: headerBar.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        ])

        if let url = URL(string: serverAddress) {
            webView.load(URLRequest(url: url))
        }
    }

    @objc private func cancelTapped() {
        dismiss(animated: true) { [weak self] in
            guard let self = self, !self.resolved else { return }
            self.call.reject("cancelled")
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard !resolved, let currentUrl = webView.url else { return }
        let currentHost = currentUrl.host ?? ""
        guard currentHost == serverHost || currentHost.hasSuffix(".\(serverHost)") else { return }

        urlLabel?.text = currentHost

        webView.configuration.websiteDataStore.httpCookieStore.getAllCookies { [weak self] cookies in
            guard let self = self, !self.resolved else { return }

            // Cookie.domain matching follows standard cookie-scoping rules: a cookie set
            // with a leading-dot domain (e.g. ".example.com") applies to that host and all
            // subdomains. Strip the leading dot before comparing so a binding cookie set on
            // a parent domain is still picked up for an exact-host match on serverHost.
            let relevantCookies = cookies.filter { cookie in
                let cookieDomain = cookie.domain.hasPrefix(".") ? String(cookie.domain.dropFirst()) : cookie.domain
                return self.serverHost == cookieDomain || self.serverHost.hasSuffix("." + cookieDomain)
            }
            guard relevantCookies.contains(where: { $0.name == "CF_Authorization" }) else { return }

            let cookieHeader = relevantCookies.map { "\($0.name)=\($0.value)" }.joined(separator: "; ")
            self.resolved = true
            DispatchQueue.main.async {
                self.dismiss(animated: true) {
                    self.call.resolve(["cookieHeader": cookieHeader])
                }
            }
        }
    }

    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
        if let host = webView.url?.host {
            urlLabel?.text = host
        }
    }
}
