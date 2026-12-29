//
//  AbsDownloader.swift
//  App
//
//  Created by advplyr on 5/13/22.
//

import Foundation
import Capacitor
import RealmSwift

@objc(AbsDownloader)
public class AbsDownloader: CAPPlugin, CAPBridgedPlugin, URLSessionDownloadDelegate {
    public var identifier = "AbsDownloaderPlugin"
    public var jsName = "AbsDownloader"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "downloadLibraryItem", returnType: CAPPluginReturnPromise)
    ]
    
    static private let downloadsDirectory = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    
    private lazy var session: URLSession = {
        let config = URLSessionConfiguration.background(withIdentifier: "AbsDownloader")
        let queue = OperationQueue()
        queue.maxConcurrentOperationCount = 5
        return URLSession(configuration: config, delegate: self, delegateQueue: queue)
    }()
    private let progressStatusQueue = DispatchQueue(label: "progress-status-queue", attributes: .concurrent)
    private var downloadItemProgress = [String: DownloadItem]()
    private var monitoringProgressTimer: Timer?

    // Download queue management
    private let downloadQueueLock = NSLock()
    private var pendingDownloadTasks: [DownloadItemPartTask] = []
    private var activeDownloadTasks: [String: DownloadItemPartTask] = [:] // By part id
    private let maxConcurrentDownloads = 3
    private var lastRouteCheck = Date.distantPast

    private let secureStorage = SecureStorage()

    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(leaveLan), name: EndpointResolver.routeChanged, object: nil)
    }


    // MARK: - Request Building

    // Without this, downloads against a CF Zero Trust-protected server would hit the CF
    // challenge page instead of the real file — the ?token= query param only authenticates
    // against ABS itself, not CF's edge, which needs the Cookie header to let the request
    // through at all. Mirrors InternalDownloadManager.kt's download()'s addHeader loop. See
    // Store.requestTargetIsPrimaryServer for why they only go to the exact primary address.
    private func buildDownloadRequest(for url: URL, server: ServerConnectionConfig) -> URLRequest {
        var request = URLRequest(url: url)
        let customHeaders = server.id == Store.serverConfig?.id ? Store.customHeaders : secureStorage.getCustomHeaders(serverConnectionConfigId: server.id)
        if let customHeaders = customHeaders, Store.requestTargetIsPrimaryServer(url.absoluteString, server: server) {
            for (key, value) in customHeaders {
                request.setValue(value, forHTTPHeaderField: key)
            }
        }
        // The app asks for this before a download, but one that was started at home can go on on the road
        request.allowsCellularAccess = Database.shared.getDeviceSettings().downloadUsingCellular != "NEVER"
        return request
    }

    /// The address and the token are added when a download starts, not when it is queued: it can wait there for a
    /// long time, and both can change in the meantime. See serverUrl in DownloadItemManager.kt.
    private func createTask(for download: DownloadItemPartTask) -> URLSessionDownloadTask? {
        guard let server = Database.shared.getServerConnectionConfigs().first(where: { $0.id == download.serverConnectionConfigId }) else { return nil }
        // Only of the server that is connected it is known if the LAN address works
        let address = server.id == Store.serverConfig?.id ? Store.effectiveAddress : server.address
        var urlString = "\(address)\(download.serverPath)?token=\(server.token)"
        if download.serverPath.hasSuffix("/cover") { urlString += "&format=jpeg" } // For cover images force to jpeg
        guard let url = URL(string: urlString) else { return nil }

        let task = session.downloadTask(with: buildDownloadRequest(for: url, server: server))
        // Store the id on the task so the download item can be pulled from the database later
        task.taskDescription = download.partId
        EndpointResolver.shared.noteUse(server, url: urlString)
        AbsLogger.info(message: "Starting download for \(download.filename) on the \(address == server.address ? "primary" : "LAN") address")
        return task
    }

    // MARK: - Download Queue Management

    private func startNextDownloadInQueue() {
        // The last check of the LAN can be minutes old, and one that failed would send a whole file through Cloudflare.
        // So look again, and wait a bit longer for the answer. See refreshRouteForDownload in DownloadItemManager.kt.
        let config = Store.serverConfig
        downloadQueueLock.lock()
        let isCheckNeeded = !pendingDownloadTasks.isEmpty && config?.localAddress?.isEmpty == false && !EndpointResolver.shared.isUsingLan(config) && Date().timeIntervalSince(lastRouteCheck) > 60
        if isCheckNeeded { lastRouteCheck = Date() }
        downloadQueueLock.unlock()

        if isCheckNeeded {
            EndpointResolver.shared.resolve(force: true, timeout: 3) { [weak self] in self?.startDownloadsInQueue() }
        } else {
            startDownloadsInQueue()
        }
    }

    private func startDownloadsInQueue() {
        var failedPartIds: [String] = []
        downloadQueueLock.lock()

        // Start downloads up to the max concurrent limit
        while activeDownloadTasks.count < maxConcurrentDownloads && !pendingDownloadTasks.isEmpty {
            var download = pendingDownloadTasks.removeFirst()
            download.task = createTask(for: download)
            guard let task = download.task else {
                AbsLogger.error(message: "Unable to start download for \(download.filename)")
                failedPartIds.append(download.partId)
                continue
            }
            activeDownloadTasks[download.partId] = download
            AbsLogger.info(message: "\(activeDownloadTasks.count)/\(maxConcurrentDownloads) active, \(pendingDownloadTasks.count) pending")
            task.resume()
        }

        downloadQueueLock.unlock()
        failedPartIds.forEach { markDownloadPartFailed($0) }
    }

    /// iOS goes on asking the same address for a download, for days if it has to. So away from home, start those
    /// that were running on the LAN address again on the primary one.
    @objc private func leaveLan() {
        let config = Store.serverConfig
        downloadQueueLock.lock()
        defer { downloadQueueLock.unlock() }

        for (partId, download) in activeDownloadTasks where download.serverConnectionConfigId == config?.id {
            guard let oldTask = download.task, let url = oldTask.originalRequest?.url, EndpointResolver.shared.isLeftBehind(config, url: url.absoluteString),
                  let newTask = createTask(for: download) else { continue }
            activeDownloadTasks[partId]?.task = newTask
            oldTask.cancel()
            newTask.resume()
        }
    }

    /// False for a task that leaveLan() has replaced
    private func isCurrent(_ task: URLSessionTask) -> Bool {
        downloadQueueLock.lock()
        defer { downloadQueueLock.unlock() }
        guard let partId = task.taskDescription, let currentTask = activeDownloadTasks[partId]?.task else { return true }
        return currentTask.taskIdentifier == task.taskIdentifier
    }

    private func markDownloadTaskCompleted(_ taskId: String) {
        downloadQueueLock.lock()
        activeDownloadTasks.removeValue(forKey: taskId)
        downloadQueueLock.unlock()

        // Try to start the next download
        startNextDownloadInQueue()
    }


    // MARK: - Progress handling

    public func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask, didFinishDownloadingTo location: URL) {
        guard isCurrent(downloadTask) else { return }

        // Mirrors InternalDownloadManager.kt's onResponse redirect check: if the final response
        // host differs from the originally-requested host, a CF challenge redirect was likely
        // silently followed and downloaded instead of the real file — fail the download rather
        // than saving an HTML challenge page to disk as if it were the real audio/ebook/cover.
        let originalHost = downloadTask.originalRequest?.url?.host ?? ""
        let finalHost = downloadTask.response?.url?.host ?? ""
        if !originalHost.isEmpty && !finalHost.isEmpty && finalHost != originalHost {
            AbsLogger.error(message: "AbsDownloader: Download redirected to unexpected host \(finalHost) (expected \(originalHost)) — possible auth challenge")
            AbsCfZeroTrust.checkSessionAndNotify()
            markDownloadPartFailed(downloadTask.taskDescription)
            return
        }

        // To iOS an error reply is a finished download like any other
        if let statusCode = (downloadTask.response as? HTTPURLResponse)?.statusCode, !(200...299).contains(statusCode) {
            AbsLogger.error(message: "AbsDownloader: Download failed with status \(statusCode)")
            markDownloadPartFailed(downloadTask.taskDescription)
            return
        }

        handleDownloadTaskUpdate(downloadTask: downloadTask) { downloadItem, downloadItemPart in
            let partId = downloadItemPart.id
            let filename = downloadItemPart.filename ?? partId
            AbsLogger.info(message: "Download completed for \(filename)")

            do {
                // Move the downloaded file into place
                guard let destinationUrl = downloadItemPart.destinationURL else {
                    throw LibraryItemDownloadError.downloadItemPartDestinationUrlNotDefined
                }
                try? FileManager.default.removeItem(at: destinationUrl)
                try FileManager.default.moveItem(at: location, to: destinationUrl)
                // Completed is the last step: when all parts are, the download is wrapped up on another thread
                try self.updatePart(partId) { part in
                    part.bytesDownloaded = part.fileSize
                    part.progress = 100
                    part.moved = true
                    part.completed = true
                }
                AbsLogger.info(message: "Move completed for \(filename) to \(destinationUrl.path)")
            } catch {
                try self.updatePart(partId) { part in
                    part.failed = true
                    part.completed = true
                }
                throw error
            }
        }
    }
    
    public func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        guard isCurrent(task) else { return }

        handleDownloadTaskUpdate(downloadTask: task) { downloadItem, downloadItemPart in
            if let error = error {
                try self.updatePart(downloadItemPart.id) { part in
                    part.failed = true
                    part.completed = true
                }

                // A hard download failure (not just a successful-but-redirected response, which
                // didFinishDownloadingTo already handles) can also mean a CF challenge rejected
                // the request outright. Test the session so the WebView re-auth flow can fire.
                AbsCfZeroTrust.checkSessionAndNotify()

                throw error
            }
        }

        // Mark this task as completed and start the next download in queue
        if let taskId = task.taskDescription {
            markDownloadTaskCompleted(taskId)
        }
    }
    
    public func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask, didWriteData bytesWritten: Int64, totalBytesWritten: Int64, totalBytesExpectedToWrite: Int64) {
        handleDownloadTaskUpdate(downloadTask: downloadTask) { downloadItem, downloadItemPart in
            // Calculate the download percentage
            let percentDownloaded = (Double(totalBytesWritten) / Double(totalBytesExpectedToWrite)) * 100

            // Only update the progress if we received accurate progress data
            if percentDownloaded >= 0.0 && percentDownloaded <= 100.0 {
                try self.updatePart(downloadItemPart.id) { part in
                    part.bytesDownloaded = Double(totalBytesWritten)
                    part.progress = percentDownloaded
                }
            }
        }
    }
    
    // Called when downloads are complete on the background thread
    public func urlSessionDidFinishEvents(forBackgroundURLSession session: URLSession) {
        DispatchQueue.main.async {
            guard let appDelegate = UIApplication.shared.delegate as? AppDelegate,
                let backgroundCompletionHandler =
                appDelegate.backgroundCompletionHandler else {
                    return
            }
            backgroundCompletionHandler()
        }
    }
    
    private func markDownloadPartFailed(_ downloadItemPartId: String?) {
        handleDownloadTaskUpdate(downloadItemPartId: downloadItemPartId) { downloadItem, downloadItemPart in
            try self.updatePart(downloadItemPart.id) { part in
                part.failed = true
                part.completed = true
            }
        }
    }

    /// Changes a part in the database. Looked up inside the write, because the download can be removed by another thread
    /// at any moment, and using a removed object crashes the app.
    private func updatePart(_ partId: String, _ update: (DownloadItemPart) -> Void) throws {
        let realm = try Realm()
        try realm.write {
            guard let part = realm.object(ofType: DownloadItemPart.self, forPrimaryKey: partId) else {
                throw LibraryItemDownloadError.downloadItemPartNotFound
            }
            update(part)
        }
    }

    private func handleDownloadTaskUpdate(downloadTask: URLSessionTask, progressHandler: DownloadProgressHandler) {
        handleDownloadTaskUpdate(downloadItemPartId: downloadTask.taskDescription, progressHandler: progressHandler)
    }

    private func handleDownloadTaskUpdate(downloadItemPartId: String?, progressHandler: DownloadProgressHandler) {
        do {
            guard let downloadItemPartId = downloadItemPartId else { throw LibraryItemDownloadError.noTaskDescription }
            AbsLogger.info(message: "Received download update for \(downloadItemPartId)")
            
            // Find the download item
            let downloadItem = Database.shared.getDownloadItem(downloadItemPartId: downloadItemPartId)
            guard var downloadItem = downloadItem else { throw LibraryItemDownloadError.downloadItemNotFound }
        
            // Find the download item part
            let part = downloadItem.downloadItemParts.first(where: { $0.id == downloadItemPartId })
            guard let part = part else { throw LibraryItemDownloadError.downloadItemPartNotFound }
            
            // Call the progress handler
            do {
                try progressHandler(downloadItem, part)
                guard !part.isInvalidated else { return }
                try? self.notifyListeners("onDownloadItemPartUpdate", data: part.asDictionary())
            } catch {
                AbsLogger.error(message: "Error while processing progress")
                debugPrint(error)
            }
            guard !downloadItem.isInvalidated else { return }

            // Update the progress
            downloadItem = downloadItem.freeze()
            self.progressStatusQueue.async(flags: .barrier) {
                self.downloadItemProgress.updateValue(downloadItem, forKey: downloadItem.id!)
            }
            self.notifyDownloadProgress()
        } catch {
            AbsLogger.error(message: "DownloadItemError")
            debugPrint(error)
        }
    }
    
    // We want to handle updating the UI in the background and throttled so we don't overload the UI with progress updates
    private func notifyDownloadProgress() {
        if self.monitoringProgressTimer?.isValid ?? false {
            AbsLogger.info(message: "Already monitoring progress, no need to start timer again")
        } else {
            DispatchQueue.runOnMainQueue {
                self.monitoringProgressTimer = Timer.scheduledTimer(withTimeInterval: 0.2, repeats: true, block: { [unowned self] t in
                    AbsLogger.info(message: "Starting monitoring download progress...")
                    
                    // Fetch active downloads in a thread-safe way
                    func fetchActiveDownloads() -> [String: DownloadItem]? {
                        self.progressStatusQueue.sync {
                            let activeDownloads = self.downloadItemProgress
                            if activeDownloads.isEmpty {
                                AbsLogger.info(message: "Finishing monitoring download progress...")
                                t.invalidate()
                            }
                            return activeDownloads
                        }
                    }
                    
                    // Remove a completed download item in a thread-safe way
                    func handleDoneDownloadItem(_ item: DownloadItem) {
                        self.progressStatusQueue.async(flags: .barrier) {
                            self.downloadItemProgress.removeValue(forKey: item.id!)
                        }
                        self.handleDownloadTaskCompleteFromDownloadItem(item)
                        if let item = Database.shared.getDownloadItem(downloadItemId: item.id!) {
                            try? item.delete()
                        }
                    }
                    
                    // Check for items done downloading. The database decides: when parts finish at the same moment, a copy can
                    // be a step behind, or arrive after its download was already handled.
                    if let activeDownloads = fetchActiveDownloads() {
                        for itemId in activeDownloads.keys {
                            guard let item = Database.shared.getDownloadItem(downloadItemId: itemId)?.freeze() else {
                                self.progressStatusQueue.async(flags: .barrier) {
                                    self.downloadItemProgress.removeValue(forKey: itemId)
                                }
                                continue
                            }
                            if item.isDoneDownloading() { handleDoneDownloadItem(item) }
                        }
                    }
                })
            }
        }
    }
    
    private func handleDownloadTaskCompleteFromDownloadItem(_ downloadItem: DownloadItem) {
        var statusNotification = [String: Any]()
        statusNotification["libraryItemId"] = downloadItem.id
        
        if ( downloadItem.didDownloadSuccessfully() ) {
            ApiClient.getLibraryItemWithProgress(libraryItemId: downloadItem.libraryItemId!, episodeId: downloadItem.episodeId) { [weak self] libraryItem in
                guard let libraryItem = libraryItem else { AbsLogger.error(message: "LibraryItem not found"); return }
                let localDirectory = libraryItem.id
                var coverFile: String?
                
                // Assemble the local library item
                let files = downloadItem.downloadItemParts.enumerated().compactMap { _, part -> LocalFile? in
                    var mimeType = part.mimeType()
                    if part.filename == "cover.jpg" {
                        coverFile = part.destinationUri
                        mimeType = "image/jpg"
                    }
                    return LocalFile(libraryItem.id, part.filename!, mimeType!, part.destinationUri!, fileSize: Int(part.destinationURL!.fileSize))
                }
                var localLibraryItem = Database.shared.getLocalLibraryItem(byServerLibraryItemId: libraryItem.id)
                if (localLibraryItem != nil && localLibraryItem!.isPodcast) {
                    try? Realm().write {
                        try? localLibraryItem?.addFiles(files, item: libraryItem)
                    }
                } else {
                    localLibraryItem = LocalLibraryItem(libraryItem, localUrl: localDirectory, server: Store.serverConfig!, files: files, coverPath: coverFile)
                    try? Database.shared.saveLocalLibraryItem(localLibraryItem: localLibraryItem!)
                }
                
                statusNotification["localLibraryItem"] = try? localLibraryItem.asDictionary()
                
                if let progress = libraryItem.userMediaProgress {
                    let episode = downloadItem.media?.episodes.first(where: { $0.id == downloadItem.episodeId })
                    let localMediaProgress = LocalMediaProgress(localLibraryItem: localLibraryItem!, episode: episode, progress: progress)
                    try? localMediaProgress.save()
                    statusNotification["localMediaProgress"] = try? localMediaProgress.asDictionary()
                }
                
                self?.notifyListeners("onItemDownloadComplete", data: statusNotification)
            }
        } else {
            self.notifyListeners("onItemDownloadComplete", data: statusNotification)
        }
    }
    
    
    // MARK: - Capacitor functions
    
    @objc func downloadLibraryItem(_ call: CAPPluginCall) {
        let libraryItemId = call.getString("libraryItemId")
        var episodeId = call.getString("episodeId")
        if ( episodeId == "null" ) { episodeId = nil }
        
        AbsLogger.info(message: "Download library item \(libraryItemId ?? "N/A") / episode \(episodeId ?? "N/A")")
        guard let libraryItemId = libraryItemId else { return call.resolve(["error": "libraryItemId not specified"]) }
        
        ApiClient.getLibraryItemWithProgress(libraryItemId: libraryItemId, episodeId: episodeId) { [weak self] libraryItem in
            if let libraryItem = libraryItem {
                AbsLogger.info(message: "Got library item from server \(libraryItem.id)")
                do {
                    if let episodeId = episodeId {
                        // Download a podcast episode
                        guard libraryItem.mediaType == "podcast" else { throw LibraryItemDownloadError.libraryItemNotPodcast }
                        let episode = libraryItem.media?.episodes.enumerated().first(where: { $1.id == episodeId })?.element
                        guard let episode = episode else { throw LibraryItemDownloadError.podcastEpisodeNotFound }
                        try self?.startLibraryItemDownload(libraryItem, episode: episode)
                    } else {
                        // Download a book
                        try self?.startLibraryItemDownload(libraryItem)
                    }
                    call.resolve()
                } catch {
                    debugPrint(error)
                    call.resolve(["error": "Failed to download"])
                }
            } else {
                call.resolve(["error": "Server request failed"])
            }
        }
    }
    
    private func startLibraryItemDownload(_ item: LibraryItem) throws {
        try startLibraryItemDownload(item, episode: nil)
    }
    
    private func startLibraryItemDownload(_ item: LibraryItem, episode: PodcastEpisode?) throws {
        let tracks = List<AudioTrack>()
        var episodeId: String?
        
        // Handle the different media type downloads
        switch item.mediaType {
        case "book":
            guard item.media?.tracks.count ?? 0 > 0 || item.media?.ebookFile != nil else { throw LibraryItemDownloadError.noTracks }
            item.media?.tracks.forEach { t in tracks.append(AudioTrack.detachCopy(of: t)!) }
        case "podcast":
            guard let episode = episode else { throw LibraryItemDownloadError.podcastEpisodeNotFound }
            guard let podcastTrack = episode.audioTrack else { throw LibraryItemDownloadError.noTracks }
            episodeId = episode.id
            tracks.append(AudioTrack.detachCopy(of: podcastTrack)!)
        default:
            throw LibraryItemDownloadError.unknownMediaType
        }
        
        // Queue up everything for downloading
        let downloadItem = DownloadItem(libraryItem: item, episodeId: episodeId, server: Store.serverConfig!)
        var tasks = [DownloadItemPartTask]()
        for (i, track) in tracks.enumerated() {
            let task = try startLibraryItemTrackDownload(downloadItemId: downloadItem.id!, item: item, position: i, track: track, episode: episode)
            downloadItem.downloadItemParts.append(task.part)
            tasks.append(task)
        }
        
        if (item.media?.ebookFile != nil) {
            let task = try startLibraryItemEbookDownload(downloadItemId: downloadItem.id!, item: item, ebookFile: item.media!.ebookFile!)
            downloadItem.downloadItemParts.append(task.part)
            tasks.append(task)
        }
        
        // Also download the cover
        if item.media?.coverPath != nil && !(item.media?.coverPath!.isEmpty ?? true) {
            if let task = try? startLibraryItemCoverDownload(downloadItemId: downloadItem.id!, item: item) {
                downloadItem.downloadItemParts.append(task.part)
                tasks.append(task)
            }
        }
        
        // Notify client of download item
        try? self.notifyListeners("onDownloadItem", data: downloadItem.asDictionary())
        
        // Persist in the database before status start coming in
        try Database.shared.saveDownloadItem(downloadItem)

        // Add all tasks to the download queue
        downloadQueueLock.lock()
        pendingDownloadTasks.append(contentsOf: tasks)
        downloadQueueLock.unlock()

        AbsLogger.info(message: "Added \(tasks.count) tasks to download queue. Starting downloads...")

        // Start downloading (up to maxConcurrentDownloads at a time)
        startNextDownloadInQueue()
    }
    
    private func startLibraryItemTrackDownload(downloadItemId: String, item: LibraryItem, position: Int, track: AudioTrack, episode: PodcastEpisode?) throws -> DownloadItemPartTask {
        AbsLogger.info(message: "TRACK \(track.contentUrl!)")

        // If we don't name metadata, then we can't proceed
        guard let filename = track.metadata?.filename else {
            throw LibraryItemDownloadError.noMetadata
        }

        let serverPath = serverPathForTrack(item: item, track: track)
        let itemDirectory = try createLibraryItemFileDirectory(item: item)
        let localUrl = "\(itemDirectory)/\(filename)"

        let part = DownloadItemPart(downloadItemId: downloadItemId, filename: filename, destination: localUrl, itemTitle: track.title ?? "Unknown", serverPath: serverPath, audioTrack: track, episode: episode, ebookFile: nil, size: track.metadata?.size ?? 0)

        return DownloadItemPartTask(part: part, serverPath: serverPath, serverConnectionConfigId: Store.serverConfig!.id, partId: part.id, filename: filename)
    }
    
    private func startLibraryItemEbookDownload(downloadItemId: String, item: LibraryItem, ebookFile: EBookFile) throws -> DownloadItemPartTask {
        let filename = ebookFile.metadata?.filename ?? "ebook.\(ebookFile.ebookFormat)"
        let serverPath = "/api/items/\(item.id)/file/\(ebookFile.ino)/download"
        let itemDirectory = try createLibraryItemFileDirectory(item: item)
        let localUrl = "\(itemDirectory)/\(filename)"

        let part = DownloadItemPart(downloadItemId: downloadItemId, filename: filename, destination: localUrl, itemTitle: filename, serverPath: serverPath, audioTrack: nil, episode: nil, ebookFile: ebookFile, size: ebookFile.metadata?.size ?? 0)

        return DownloadItemPartTask(part: part, serverPath: serverPath, serverConnectionConfigId: Store.serverConfig!.id, partId: part.id, filename: filename)
    }
    
    private func startLibraryItemCoverDownload(downloadItemId: String, item: LibraryItem) throws -> DownloadItemPartTask {
        let filename = "cover.jpg"
        let serverPath = "/api/items/\(item.id)/cover"
        let itemDirectory = try createLibraryItemFileDirectory(item: item)
        let localUrl = "\(itemDirectory)/\(filename)"

        // Find library file to get cover size
        let coverLibraryFile = item.libraryFiles.first(where: {
            $0.metadata?.path == item.media?.coverPath
        })

        let part = DownloadItemPart(downloadItemId: downloadItemId, filename: filename, destination: localUrl, itemTitle: "cover", serverPath: serverPath, audioTrack: nil, episode: nil, ebookFile: nil, size: coverLibraryFile?.metadata?.size ?? 0)

        return DownloadItemPartTask(part: part, serverPath: serverPath, serverConnectionConfigId: Store.serverConfig!.id, partId: part.id, filename: filename)
    }
    
    private func serverPathForTrack(item: LibraryItem, track: AudioTrack) -> String {
        // TODO: Future server release should include ino with AudioFile or FileMetadata
        let trackPath = track.metadata?.path ?? ""
        
        var audioFileIno = ""
        if (item.mediaType == "podcast") {
            let podcastEpisodes = item.media?.episodes ?? List<PodcastEpisode>()
            let matchingEpisode = podcastEpisodes.first(where: { $0.audioFile?.metadata?.path == trackPath })
            audioFileIno = matchingEpisode?.audioFile?.ino ?? ""
        } else {
            let audioFiles = item.media?.audioFiles ?? List<AudioFile>()
            let matchingAudioFile = audioFiles.first(where: { $0.metadata?.path == trackPath })
            audioFileIno = matchingAudioFile?.ino ?? ""
        }

        return "/api/items/\(item.id)/file/\(audioFileIno)/download"
    }
    
    private func createLibraryItemFileDirectory(item: LibraryItem) throws -> String {
        let itemDirectory = item.id
        AbsLogger.info(message: "ITEM DIR \(itemDirectory)")
        
        guard AbsDownloader.itemDownloadFolder(path: itemDirectory) != nil else {
            AbsLogger.error(message: "Failed to CREATE LI DIRECTORY \(itemDirectory)")
            throw LibraryItemDownloadError.failedDirectory
        }
        
        return itemDirectory
    }
    
    static func itemDownloadFolder(path: String) -> URL? {
        do {
            var itemFolder = AbsDownloader.downloadsDirectory.appendingPathComponent(path)
            
            if !FileManager.default.fileExists(atPath: itemFolder.path) {
                try FileManager.default.createDirectory(at: itemFolder, withIntermediateDirectories: true)
            }
            
            // Make sure we don't backup download files to iCloud
            var resourceValues = URLResourceValues()
            resourceValues.isExcludedFromBackup = true
            try itemFolder.setResourceValues(resourceValues)
            
            return itemFolder
        } catch {
            AbsLogger.error(message: "Failed to CREATE LI DIRECTORY \(error)", error: error)
            return nil
        }
    }
    
}


// MARK: - Class structs

typealias DownloadProgressHandler = (_ downloadItem: DownloadItem, _ downloadItemPart: DownloadItemPart) throws -> Void

struct DownloadItemPartTask {
    let part: DownloadItemPart
    var task: URLSessionDownloadTask? // Set when it starts
    let serverPath: String
    let serverConnectionConfigId: String
    let partId: String // Cache the ID to avoid cross-thread Realm access
    let filename: String // Cache the filename to avoid cross-thread Realm access
}

enum LibraryItemDownloadError: String, Error {
    case noTracks = "No tracks on library item"
    case noMetadata = "No metadata for track, unable to download"
    case libraryItemNotPodcast = "Library item is not a podcast but episode was requested"
    case podcastEpisodeNotFound = "Invalid podcast episode not found"
    case podcastOnlySupported = "Only podcasts are supported for this function"
    case unknownMediaType = "Unknown media type"
    case failedDirectory = "Failed to create directory"
    case failedDownload = "Failed to download item"
    case noTaskDescription = "No task description"
    case downloadItemNotFound = "DownloadItem not found"
    case downloadItemPartNotFound = "DownloadItemPart not found"
    case downloadItemPartDestinationUrlNotDefined = "DownloadItemPart destination URL not defined"
    case libraryItemNotFound = "LibraryItem not found for id"
}
