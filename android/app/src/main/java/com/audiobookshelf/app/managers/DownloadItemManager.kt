package com.audiobookshelf.app.managers

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.StatFs
import androidx.documentfile.provider.DocumentFile
import com.anggrayudi.storage.file.fullName
import com.audiobookshelf.app.data.DownloadUsingCellularSetting
import com.audiobookshelf.app.device.DeviceManager
import com.audiobookshelf.app.device.EndpointResolver
import com.audiobookshelf.app.device.FolderScanner
import com.audiobookshelf.app.models.DownloadItem
import com.audiobookshelf.app.models.DownloadItemPart
import com.audiobookshelf.app.plugins.AbsCfZeroTrust
import com.audiobookshelf.app.plugins.AbsLogger
import com.audiobookshelf.app.server.ApiHandler
import com.fasterxml.jackson.core.json.JsonReadFeature
import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import com.getcapacitor.JSObject
import java.io.File
import java.io.FileInputStream
import java.util.concurrent.ConcurrentHashMap
import kotlin.math.min
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Manages the process-owned queue for app-managed downloads. */
class DownloadItemManager(
        private val folderScanner: FolderScanner,
        private val context: Context,
        private var clientEventEmitter: DownloadEventEmitter
) {
  private val tag = "DownloadItemManager"
  private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
  private val activeCalls = ConcurrentHashMap<String, InternalDownloadManager.DownloadHandle>()
  private val safFolderLocks = ConcurrentHashMap<String, Any>()
  private val scanLocks = ConcurrentHashMap<String, Any>()
  private val reservations = mutableMapOf<String, Long>()
  private val lastPersistTime = mutableMapOf<String, Long>()
  private val finalizingItems = mutableSetOf<String>()
  private val refreshingServerIds = mutableSetOf<String>()
  private val apiHandler = ApiHandler(context)
  private var watcherRunning = false
  private val jacksonMapper =
          jacksonObjectMapper()
                  .enable(JsonReadFeature.ALLOW_UNESCAPED_CONTROL_CHARS.mappedFeature())

  var downloadItemQueue: MutableList<DownloadItem> = mutableListOf()
    private set
  var currentDownloadItemParts: MutableList<DownloadItemPart> = mutableListOf()
    private set

  /** What the downloads wait for while none of them can run */
  enum class WaitingFor { CONNECTION, CLOUDFLARE_LOGIN }

  /**
   * The pause of a server that couldn't be reached or wants a new Cloudflare login. [connection] is what the
   * failed request was made with (see [connectionOf]); once that changes, the pause is over. [tries] sets how
   * long the next pause is, [triesAlone] are those in a row during which no other file was coming in.
   */
  private class Hold(
          val waitingFor: WaitingFor,
          val connection: String,
          val tries: Int,
          val triesAlone: Int,
          val since: Long,
          val until: Long
  )

  private val holds = mutableMapOf<String, Hold>()
  // The login the user was asked to renew, per server, so that a later try with the same one doesn't ask again
  private val askedToRenew = mutableMapOf<String, String>()
  /** What was said last, for a page of the app that starts listening later. Null as soon as one of them tries again. */
  @Volatile var shownWaiting: WaitingFor? = null
    private set

  interface DownloadEventEmitter {
    fun onDownloadItem(downloadItem: DownloadItem)
    fun onDownloadItemPartUpdate(downloadItemPart: DownloadItemPart)
    fun onDownloadItemComplete(jsobj: JSObject)
    fun onQueueChanged(hasWork: Boolean)
    fun onWaiting(waitingFor: WaitingFor) {}
  }

  interface InternalProgressCallback {
    fun onSizeResolved(totalBytes: Long)
    fun onProgress(totalBytesWritten: Long, progress: Long)
    fun onComplete(failed: Boolean)
    fun onAuthError()
    /** The server couldn't be reached, or the connection broke. What was written so far is still good. */
    fun onConnectionProblem(reason: String)
    /** A web page came instead of the file, [redirected] if from another host. Nothing was written. */
    fun onWebPage(redirected: Boolean)
  }

  @Synchronized
  fun setEventEmitter(eventEmitter: DownloadEventEmitter) {
    clientEventEmitter = eventEmitter
    // The app was opened: try again now, and ask for a login again if that is still what's missing
    forgetPauses()
    downloadItemQueue.forEach(clientEventEmitter::onDownloadItem)
    notifyQueueChanged()
  }

  @Synchronized
  fun restoreQueue() {
    if (downloadItemQueue.isNotEmpty()) return
    DeviceManager.dbManager.getDownloadItems().forEach { item ->
      item.downloadItemParts.filter { it.moved }.forEach { part ->
        if (!finalizedFileExists(part)) {
          AbsLogger.error(tag, "Finalized file is missing; resetting ${part.filename}")
          part.moved = false
          part.completed = false
          part.completedDestinationUri = null
          part.downloadId = null
          part.reusedExistingFile = false
        }
      }
      if (item.isDownloadFinished) {
        downloadItemQueue.add(item)
        checkDownloadItemFinished(item)
        return@forEach
      }
      var resetFailed = false
      item.downloadItemParts.forEach { part ->
        if (part.moved) return@forEach
        if (!resetPartForFreshDownload(part)) resetFailed = true
      }
      if (resetFailed) {
        item.terminalFailureAt = item.terminalFailureAt ?: System.currentTimeMillis()
        item.stagingCleanupAt = null
      }
      if (item.terminalFailureAt != null) {
        item.downloadItemParts.filter { !it.moved }.forEach { it.failed = true }
      }
      downloadItemQueue.add(item)
      if (item.terminalFailureAt != null) IncompleteDownloadCleanup.schedule(context, item)
      clientEventEmitter.onDownloadItem(item)
    }
    notifyQueueChanged()
  }

  @Synchronized
  fun addDownloadItem(downloadItem: DownloadItem) {
    val existingItem = downloadItemQueue.find { it.id == downloadItem.id }
    if (existingItem != null) {
      return
    }
    persist(downloadItem, force = true)
    downloadItemQueue.add(downloadItem)
    clientEventEmitter.onDownloadItem(downloadItem)
    notifyQueueChanged()
  }

  @Synchronized
  fun retryDownloadItem(downloadItemId: String): Boolean {
    val item = downloadItemQueue.find { it.id == downloadItemId } ?: return false
    if (item.downloadItemParts.any { it in currentDownloadItemParts }) return false
    if (item.isDownloadFinished) return false
    if (item.downloadItemParts.none { it.failed }) {
      // Still queued or waiting. Starting over would throw away what it already has, so only try again now.
      holds.remove(item.serverConnectionConfigId)
      return true
    }
    synchronized(IncompleteDownloadCleanup) {
      var resetFailed = false
      item.downloadItemParts.filter { !it.moved }.forEach { part ->
        if (!resetPartForFreshDownload(part)) resetFailed = true
      }
      if (resetFailed) {
        item.downloadItemParts.filter { !it.moved }.forEach { it.failed = true }
        persist(item, force = true)
        return false
      }
      item.terminalFailureAt = null
      item.stagingCleanupAt = null
      IncompleteDownloadCleanup.cancel(context, item.id)
      persist(item, force = true)
    }
    clientEventEmitter.onDownloadItem(item)
    notifyQueueChanged()
    return true
  }

  @Synchronized
  fun resumeWork() {
    shownWaiting = null // the notification may be a new one
    checkUpdateDownloadQueue()
    notifyQueueChanged()
  }

  @Synchronized
  fun cancelAll() {
    activeCalls.values.forEach(InternalDownloadManager.DownloadHandle::cancel)
    activeCalls.clear()
    downloadItemQueue.forEach { item ->
      item.downloadItemParts.forEach { part ->
        File(part.destinationPath).delete()
        if (part.moved && !part.reusedExistingFile && part.isInternalStorage) {
          File(part.finalDestinationPath).delete()
        } else if (part.moved && !part.reusedExistingFile) {
          part.completedDestinationUri?.let { uri ->
            try {
              DocumentFile.fromSingleUri(context, Uri.parse(uri))?.delete()
            } catch (e: Exception) {
              AbsLogger.error(
                      tag,
                      "Could not delete cancelled SAF file ${part.filename}: ${e.message}"
              )
            }
          }
        }
      }
      IncompleteDownloadCleanup.cancel(context, item.id)
      DeviceManager.dbManager.removeDownloadItem(item.id)
    }
    currentDownloadItemParts.clear()
    reservations.clear()
    forgetPauses()
    downloadItemQueue.clear()
    notifyQueueChanged()
  }

  @Synchronized
  fun hasWork(): Boolean =
          finalizingItems.isNotEmpty() ||
                  downloadItemQueue.any { item ->
                    item.downloadItemParts.any { part ->
                      (!part.moved && !part.failed) || part.isMoving
                    }
                  }

  @Synchronized
  private fun checkUpdateDownloadQueue() {
    downloadItemQueue.toList().forEach { item ->
      var slots = MAX_SIMULTANEOUS_DOWNLOADS - currentDownloadItemParts.size
      if (slots <= 0) return@forEach
      item.downloadItemParts
              .filter { part ->
                part.completed &&
                        !part.moved &&
                        !part.failed &&
                        !part.isMoving &&
                        part !in currentDownloadItemParts &&
                        File(part.destinationPath).exists() &&
                        !hasActiveDestinationConflict(part)
              }
              .take(slots)
              .forEach { part ->
                currentDownloadItemParts.add(part)
                part.downloadId = APP_MANAGED_DOWNLOAD_ID
              }
      slots = MAX_SIMULTANEOUS_DOWNLOADS - currentDownloadItemParts.size
      if (slots <= 0) return@forEach
      // "Never download on cellular" was only checked when Download was tapped, so parts queued at home
      // kept going over mobile data after leaving. Hold new parts until Wi-Fi is back.
      if (cellularBlocked()) return@forEach
      // While the access token is being renewed every new part would only get another 401
      if (item.serverConnectionConfigId in refreshingServerIds || waitingFor(item) != null) return@forEach
      // After a pause one file is enough to find out whether the server is back (see onProgress)
      val hold = holds[item.serverConnectionConfigId]
      if (hold != null && runningPartsOf(item.serverConnectionConfigId).any { startedAfter(hold, it) }) return@forEach
      item.getNextDownloadItemParts(if (hold != null) 1 else slots).forEach { part ->
        val existingFile = findSharedStorageFile(part)
        if (existingFile != null) {
          part.bytesDownloaded = existingFile.length()
          part.progress = 100L
          part.completedDestinationUri = existingFile.uri.toString()
          part.reusedExistingFile = true
          File(part.destinationPath).delete()
          completePart(item, part)
          clientEventEmitter.onDownloadItemPartUpdate(part)
          return@forEach
        }
        if (completeFromExistingInternalCover(item, part)) return@forEach
        if (hasActiveDestinationConflict(part)) {
          leaveQueued(item, part)
        } else if (part.fileSize <= 0L && currentDownloadItemParts.any { it.fileSize <= 0L }) {
          leaveQueued(item, part)
        } else if (tryReserve(part)) startDownload(item, part)
        else {
          part.waitingForSpace = true
          part.lastUpdateTime = System.currentTimeMillis()
          persist(item)
          clientEventEmitter.onDownloadItemPartUpdate(part)
        }
      }
    }
    if (hasWork()) {
      startWatchingDownloads()
    } else {
      forgetPauses()
      notifyQueueChanged()
    }
    showWaiting()
  }

  private fun startDownload(item: DownloadItem, part: DownloadItemPart) {
    val stagingFile = File(part.destinationPath)
    stagingFile.parentFile?.mkdirs()
    part.downloadId = APP_MANAGED_DOWNLOAD_ID
    part.waitingForSpace = false
    part.lastUpdateTime = System.currentTimeMillis()
    currentDownloadItemParts.add(part)
    persist(item, force = true)
    AbsLogger.info(tag, "Starting download for ${part.filename}")
    refreshRouteForDownload()
    val activeConfig = DeviceManager.serverConnectionConfig
    val token =
            if (activeConfig?.id == item.serverConnectionConfigId) activeConfig.token
            else
                    DeviceManager.getServerConnectionConfig(item.serverConnectionConfigId)?.token
                            ?: DeviceManager.token
    val url = serverUrl(item, part)
    val connection = connectionOf(item)
    noteDownloadStart(part, url)
    val handle =
            InternalDownloadManager(
                            stagingFile,
                            part.fileSize,
                            object : InternalProgressCallback {
                              override fun onSizeResolved(totalBytes: Long) {
                                synchronized(this@DownloadItemManager) {
                                  if (part !in currentDownloadItemParts || totalBytes < 0L) return
                                  if (part.fileSize == totalBytes) return
                                  AbsLogger.info(
                                          tag,
                                          "Using server size $totalBytes instead of metadata size ${part.fileSize} for ${part.filename}"
                                  )
                                  part.fileSize = totalBytes
                                  part.lastUpdateTime = System.currentTimeMillis()
                                  persist(item, force = true)
                                  clientEventEmitter.onDownloadItemPartUpdate(part)
                                }
                              }

                              override fun onProgress(totalBytesWritten: Long, progress: Long) {
                                synchronized(this@DownloadItemManager) {
                                  if (part !in currentDownloadItemParts) return
                                  part.bytesDownloaded = totalBytesWritten
                                  part.progress = progress
                                  part.lastUpdateTime = System.currentTimeMillis()
                                  // The token was accepted. A long download can outlive several of them.
                                  part.authRetryCount = 0
                                  // The server is there and the login works. Only a part that was started after
                                  // the pause shows that: one from before was let in earlier and just keeps coming.
                                  val hold = holds[item.serverConnectionConfigId]
                                  if (hold != null && startedAfter(hold, part)) {
                                    holds.remove(item.serverConnectionConfigId)
                                    askedToRenew.remove(item.serverConnectionConfigId)
                                  }
                                  persist(item)
                                }
                              }

                              override fun onComplete(failed: Boolean) {
                                synchronized(this@DownloadItemManager) {
                                  if (part !in currentDownloadItemParts) return
                                  part.failed = failed
                                  part.completed = !failed
                                  part.lastUpdateTime = System.currentTimeMillis()
                                  activeCalls.remove(part.id)
                                  persist(item, force = true)
                                }
                              }

                              override fun onAuthError() {
                                synchronized(this@DownloadItemManager) {
                                  if (part !in currentDownloadItemParts) return
                                  handleAuthError(item, part)
                                }
                              }

                              override fun onConnectionProblem(reason: String) {
                                synchronized(this@DownloadItemManager) {
                                  if (part !in currentDownloadItemParts) return
                                  waitForServer(item, part, WaitingFor.CONNECTION, connection, reason)
                                }
                              }

                              override fun onWebPage(redirected: Boolean) {
                                synchronized(this@DownloadItemManager) {
                                  if (part !in currentDownloadItemParts) return
                                  handleWebPage(item, part, connection, redirected)
                                }
                              }
                            },
                            { hasAvailableSpace(part) }
                    )
                    .download(url, token, ApiHandler.customHeadersFor(url, DeviceManager.getServerConnectionConfig(item.serverConnectionConfigId)))
    if (part in currentDownloadItemParts && !part.completed && !part.failed) {
      activeCalls[part.id] = handle
    }
  }

  @Synchronized
  private fun startWatchingDownloads() {
    if (watcherRunning) return
    watcherRunning = true
    scope.launch {
      while (true) {
        val activeParts =
                synchronized(this@DownloadItemManager) { currentDownloadItemParts.toList() }
        activeParts.forEach(::handlePartUpdate)
        var nothingRunning = false
        synchronized(this@DownloadItemManager) {
          checkUpdateDownloadQueue()
          if (!hasWork()) {
            watcherRunning = false
            notifyQueueChanged()
            return@launch
          }
          nothingRunning = currentDownloadItemParts.isEmpty()
        }
        delay(if (nothingRunning) WAITING_INTERVAL_MS else WATCH_INTERVAL_MS)
      }
    }
  }

  private fun handlePartUpdate(part: DownloadItemPart) {
    clientEventEmitter.onDownloadItemPartUpdate(part)
    val item =
            synchronized(this) { downloadItemQueue.find { it.id == part.downloadItemId } }
                    ?: run {
                      removeActivePart(part)
                      return
                    }
    if (!part.completed && !part.failed) {
      val lastUpdate = part.lastUpdateTime ?: return
      if (System.currentTimeMillis() - lastUpdate > STALL_TIMEOUT_MS) {
        AbsLogger.error(tag, "Download stalled: ${part.filename}")
        activeCalls.remove(part.id)?.cancel()
        waitForServer(item, part, WaitingFor.CONNECTION, connectionOf(item), "Download stalled")
      }
      return
    }
    if (part.failed) {
      failOrRetry(item, part, "Transfer failed")
      return
    }
    if (part.isInternalStorage) finalizeInternalFile(item, part) else moveDownloadedFile(item, part)
  }

  @Synchronized
  private fun failOrRetry(item: DownloadItem, part: DownloadItemPart, reason: String) {
    removeActivePart(part)
    part.retryCount += 1
    reservations.remove(part.destinationPath)
    if (part.retryCount > MAX_RETRIES) {
      markTerminalFailure(item, part, "$reason after $MAX_RETRIES retries")
      return
    }
    requeue(item, part)
  }

  /** Puts a part back in the queue. What it already has on disk stays, so the next try continues from there. */
  private fun requeue(item: DownloadItem, part: DownloadItemPart) {
    removeActivePart(part)
    reservations.remove(part.destinationPath)
    part.failed = false
    part.completed = false
    part.downloadId = null
    part.isMoving = false
    persist(item, force = true)
    clientEventEmitter.onDownloadItemPartUpdate(part)
  }

  /**
   * The server couldn't be reached, or wants a new Cloudflare login. That says nothing about the file, so it
   * costs none of its retries. The whole server pauses, because its other files would fail the same way: longer
   * after each try, and only until its connection or login changes. It is given up on after
   * [MAX_TRIES_WITHOUT_ANSWER] in a row. A try doesn't count while another file comes in: the server is there and
   * may just allow only one at a time. Without any network there are no tries to count, and a login is waited for.
   */
  @Synchronized
  private fun waitForServer(
          item: DownloadItem,
          part: DownloadItemPart,
          waitingFor: WaitingFor,
          connection: String,
          reason: String
  ) {
    val serverId = item.serverConnectionConfigId
    val now = System.currentTimeMillis()
    val last = holds[serverId]?.takeIf { it.waitingFor == waitingFor && it.connection == connection }
    // Files that run side by side fail together, and the first of them already set the pause
    if (last != null && now < last.until) {
      requeue(item, part)
      return
    }
    val tries = (last?.tries ?: 0) + 1
    val isOnlyOne = runningPartsOf(serverId).none { it !== part }
    val triesAlone = if (isOnlyOne) (last?.triesAlone ?: 0) + 1 else 0
    if (waitingFor == WaitingFor.CONNECTION && triesAlone > MAX_TRIES_WITHOUT_ANSWER) {
      giveUpOnServer(serverId, "$reason, $MAX_TRIES_WITHOUT_ANSWER times in a row")
      return
    }
    requeue(item, part)
    val pause =
            if (waitingFor == WaitingFor.CLOUDFLARE_LOGIN) LOGIN_PAUSE_MS
            else min(FIRST_PAUSE_MS shl min(tries - 1, 5), MAX_PAUSE_MS)
    holds[serverId] = Hold(waitingFor, connection, tries, triesAlone, now, now + pause)
    AbsLogger.info(tag, "$reason: downloads wait up to ${pause / 1000L}s before the next try")

    // Leaving or reaching home changes which address works. The player keeps track of that, but only while it
    // is running, and a download would go on asking the home address from the road.
    if (waitingFor == WaitingFor.CONNECTION && serverId == DeviceManager.serverConnectionConfigId) {
      EndpointResolver.onNetworkChanged(DeviceManager.serverConnectionConfig, isOnMobileData())
    }
  }

  /** Ends all unfinished downloads of a server. Files that are already done are kept for another try. */
  private fun giveUpOnServer(serverConnectionConfigId: String, reason: String) {
    holds.remove(serverConnectionConfigId)
    downloadItemQueue.filter { it.serverConnectionConfigId == serverConnectionConfigId }.forEach { item ->
      item.downloadItemParts.filter { !it.completed && !it.failed }.forEach { part ->
        activeCalls.remove(part.id)?.cancel()
        markTerminalFailure(item, part, reason)
      }
    }
  }

  /**
   * A web page came instead of the file. If the server is behind Cloudflare and sent us elsewhere, its login
   * has expired: ask the user to renew it, once, and wait for that. Any other page (the sign-in of a hotel's
   * Wi-Fi, say) just means that the server can't be reached from here yet.
   */
  private fun handleWebPage(item: DownloadItem, part: DownloadItemPart, connection: String, redirected: Boolean) {
    val serverId = item.serverConnectionConfigId
    if (!redirected || !AbsCfZeroTrust.isCfConnection(DeviceManager.getServerConnectionConfig(serverId))) {
      waitForServer(item, part, WaitingFor.CONNECTION, connection, "Got a web page instead of the file")
      return
    }
    waitForServer(item, part, WaitingFor.CLOUDFLARE_LOGIN, connection, "The Cloudflare login has expired")
    // The login may have been renewed while this request was on its way. The app can only renew the login of
    // the server it is connected to; another one is asked for when the user switches to it.
    if (connection != connectionOf(item) || serverId != DeviceManager.serverConnectionConfigId) return
    val login = loginOf(item)
    if (askedToRenew.put(serverId, login) != login) AbsCfZeroTrust.notifyCfSessionExpired()
  }

  /** What has to happen before this item can go on, or null if nothing is in the way */
  private fun waitingFor(item: DownloadItem): WaitingFor? {
    if (networkId() == null) return WaitingFor.CONNECTION
    val hold = holds[item.serverConnectionConfigId] ?: return null
    return hold.waitingFor.takeIf { System.currentTimeMillis() < hold.until && hold.connection == connectionOf(item) }
  }

  /** Says in the notification what the downloads are waiting for, each time that changes */
  private fun showWaiting() {
    val reason =
            if (currentDownloadItemParts.isNotEmpty()) null
            else downloadItemQueue.filter { it.getNextDownloadItemParts(1).isNotEmpty() }.firstNotNullOfOrNull { waitingFor(it) }
    if (reason == shownWaiting) return
    shownWaiting = reason
    if (reason != null) clientEventEmitter.onWaiting(reason)
  }

  private fun forgetPauses() {
    holds.clear()
    askedToRenew.clear()
  }

  private fun runningPartsOf(serverConnectionConfigId: String): List<DownloadItemPart> =
          downloadItemQueue.filter { it.serverConnectionConfigId == serverConnectionConfigId }
                  .flatMap { it.downloadItemParts }
                  .filter { it in currentDownloadItemParts }

  private fun startedAfter(hold: Hold, part: DownloadItemPart): Boolean =
          (partRuns[part.id]?.startedAt ?: 0L) >= hold.since

  /** Everything a request to this item's server depends on: the network, the route and the login */
  private fun connectionOf(item: DownloadItem): String = "${networkId()}|${serverBase(item)}|${loginOf(item)}"

  private fun loginOf(item: DownloadItem): String =
          DeviceManager.getServerConnectionConfig(item.serverConnectionConfigId)?.customHeaders.toString()

  /** Differs for every network the phone connects to, also when it gets the same one back. Null without any. */
  private fun networkId(): String? {
    val manager = connectivityManager ?: return ""
    return manager.activeNetwork?.toString()
  }

  private fun isOnMobileData(): Boolean =
          connectivityManager?.let { it.getNetworkCapabilities(it.activeNetwork) }
                  ?.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) == true

  private val connectivityManager
    get() = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager

  /** A 401 refreshes the token for this queued item's server without consuming transfer retries. */
  @Synchronized
  private fun handleAuthError(item: DownloadItem, part: DownloadItemPart) {
    removeActivePart(part)
    reservations.remove(part.destinationPath)
    part.downloadId = null
    part.isMoving = false
    part.failed = false
    part.completed = false
    part.authRetryCount += 1
    part.lastUpdateTime = System.currentTimeMillis()
    if (part.authRetryCount > MAX_AUTH_RETRIES) {
      markTerminalFailure(item, part, "Unauthorized after $MAX_AUTH_RETRIES token refresh attempts")
      return
    }

    AbsLogger.info(
            tag,
            "Refreshing token after 401 for ${part.filename} (attempt ${part.authRetryCount})"
    )
    persist(item, force = true)
    clientEventEmitter.onDownloadItemPartUpdate(part)
    refreshTokenThenResume(item.serverConnectionConfigId)
  }

  private fun refreshTokenThenResume(serverConnectionConfigId: String) {
    if (!refreshingServerIds.add(serverConnectionConfigId)) return
    apiHandler.refreshAuthTokens(serverConnectionConfigId) { result ->
      synchronized(this@DownloadItemManager) {
        refreshingServerIds.remove(serverConnectionConfigId)
        when (result) {
          is ApiHandler.RefreshResult.Success -> {
            AbsLogger.info(
                    tag,
                    "Token refresh succeeded; resuming downloads for $serverConnectionConfigId"
            )
            checkUpdateDownloadQueue()
          }
          ApiHandler.RefreshResult.Rejected ->
                  parkedAuthParts(serverConnectionConfigId).forEach { (item, part) ->
                    markTerminalFailure(item, part, "Unable to refresh download authorization")
                  }
          // No connection, or another refresh is already running. Retrying at once would use up
          // MAX_AUTH_RETRIES within a second, so wait like for any other connection problem.
          ApiHandler.RefreshResult.Transient ->
                  parkedAuthParts(serverConnectionConfigId).forEach { (item, part) ->
                    part.authRetryCount -= 1
                    waitForServer(item, part, WaitingFor.CONNECTION, connectionOf(item), "Token refresh could not be completed")
                  }
        }
      }
    }
  }

  /** The parts that got a 401 and wait for a new access token */
  private fun parkedAuthParts(serverConnectionConfigId: String): List<Pair<DownloadItem, DownloadItemPart>> =
          downloadItemQueue.filter { it.serverConnectionConfigId == serverConnectionConfigId }.flatMap { item ->
            item.downloadItemParts
                    .filter {
                      it.authRetryCount > 0 &&
                              !it.completed &&
                              !it.failed &&
                              it.downloadId == null &&
                              it !in currentDownloadItemParts
                    }
                    .map { part -> item to part }
          }

  @Synchronized
  private fun markTerminalFailure(item: DownloadItem, part: DownloadItemPart, reason: String) {
    AbsLogger.error(tag, "$reason: ${part.filename}")
    removeActivePart(part)
    reservations.remove(part.destinationPath)
    part.failed = true
    part.completed = false
    part.downloadId = null
    part.isMoving = false
    item.terminalFailureAt = item.terminalFailureAt ?: System.currentTimeMillis()
    item.stagingCleanupAt = null
    persist(item, force = true)
    IncompleteDownloadCleanup.schedule(context, item)
    clientEventEmitter.onDownloadItemPartUpdate(part)
    reportIfItemFailed(item)
    notifyQueueChanged()
  }

  /** Tells the user that an item failed, once none of its files can go on. Without this it just disappears. */
  private fun reportIfItemFailed(item: DownloadItem) {
    val failedParts = item.downloadItemParts.count { it.failed }
    if (failedParts == 0 || item.downloadItemParts.any { !it.moved && !it.failed }) return
    AbsLogger.error(tag, "Download of \"${item.itemTitle}\" failed: $failedParts of ${item.downloadItemParts.size} files")
    clientEventEmitter.onDownloadItemComplete(
            JSObject().apply {
              put("libraryItemId", item.id)
              put("localFolderId", item.localFolder.id)
              put("failedParts", failedParts)
              put("totalParts", item.downloadItemParts.size)
            }
    )
  }

  private fun finalizeInternalFile(item: DownloadItem, part: DownloadItemPart) {
    if (part.moved || part.isMoving) return
    part.isMoving = true
    val stagingFile = File(part.destinationPath)
    val finalFile = File(part.finalDestinationPath)
    finalFile.parentFile?.mkdirs()
    val backup = File(finalFile.parentFile, ".${finalFile.name}.abs-backup")
    try {
      if (backup.exists() && !backup.delete()) throw IllegalStateException("Could not clear backup")
      if (finalFile.exists() && !finalFile.renameTo(backup))
              throw IllegalStateException("Could not protect existing file")
      if (!stagingFile.renameTo(finalFile)) {
        if (backup.exists()) backup.renameTo(finalFile)
        throw IllegalStateException("Could not finalize internal staging file")
      }
      backup.delete()
      AbsLogger.info(tag, "Move completed for ${part.filename} to ${finalFile.absolutePath}")
      completePart(item, part)
    } catch (e: Exception) {
      part.isMoving = false
      part.failed = true
      failOrRetry(item, part, e.message ?: "Internal finalization failed")
    }
  }

  private fun moveDownloadedFile(item: DownloadItem, part: DownloadItemPart) {
    if (part.moved || part.isMoving) return
    val root =
            DocumentFile.fromTreeUri(context, Uri.parse(part.localFolderUrl))
                    ?: return failFinalization(item, part, "Could not resolve SAF destination")
    part.isMoving = true
    persist(item, force = true)
    scope.launch {
      try {
        if (!hasAvailableSpace(part))
                throw IllegalStateException("Insufficient storage for SAF copy")
        val folderKey = "${root.uri}/${part.finalDestinationSubfolder}"
        val folderLock = safFolderLocks.computeIfAbsent(folderKey) { Any() }
        val folder =
                synchronized(folderLock) { getOrCreateFolder(root, part.finalDestinationSubfolder) }
                        ?: throw IllegalStateException("Could not create SAF destination folder")
        val temporaryName = ".${part.filename}.${part.id.hashCode()}.part"
        folder.findFile(temporaryName)?.delete()
        val temporary =
                folder.createFile(mimeTypeFor(part), temporaryName)
                        ?: throw IllegalStateException("Could not create SAF temporary file")
        val staging = File(part.destinationPath)
        FileInputStream(staging).use { input ->
          context.contentResolver.openOutputStream(temporary.uri, "w")?.use { input.copyTo(it) }
                  ?: throw IllegalStateException("Could not open SAF output stream")
        }
        if (temporary.length() != staging.length())
                throw IllegalStateException("SAF copy size mismatch")
        val existing = findDocumentByFilename(folder, part)
        if (existing != null && !existing.delete())
                throw IllegalStateException("Could not replace existing file")
        if (!temporary.renameTo(part.filename))
                throw IllegalStateException("Could not finalize SAF temporary file")
        val destination =
                findDocumentByFilename(folder, part)
                        ?: throw IllegalStateException("Could not reopen finalized SAF file")
        if (destination.length() != staging.length())
                throw IllegalStateException("SAF final size mismatch")
        if (!staging.delete()) AbsLogger.error(tag, "Could not remove staging file ${staging.name}")
        part.completedDestinationUri = destination.uri.toString()
        AbsLogger.info(tag, "Move completed for ${part.filename} to ${destination.uri}")
        completePart(item, part)
      } catch (e: Exception) {
        failFinalization(item, part, "SAF copy failed: ${e.message}")
      }
    }
  }

  @Synchronized
  private fun failFinalization(item: DownloadItem, part: DownloadItemPart, message: String) {
    AbsLogger.error(tag, message)
    part.isMoving = false
    part.failed = true
    failOrRetry(item, part, message)
  }

  @Synchronized
  private fun completePart(item: DownloadItem, part: DownloadItemPart) {
    part.moved = true
    part.completed = true
    part.failed = false
    part.isMoving = false
    reservations.remove(part.destinationPath)
    removeActivePart(part)
    persist(item, force = true)
    checkDownloadItemFinished(item)
    reportIfItemFailed(item)
  }

  @Synchronized
  private fun checkDownloadItemFinished(item: DownloadItem) {
    if (!item.isDownloadFinished || !finalizingItems.add(item.id)) return
    IncompleteDownloadCleanup.cancel(context, item.id)
    scope.launch {
      try {
        val scanLock = scanLocks.computeIfAbsent(scanDestinationKey(item)) { Any() }
        synchronized(scanLock) {
          folderScanner.scanDownloadItem(item) { scanResult ->
            val event =
                    JSObject().apply {
                      put("libraryItemId", item.id)
                      put("localFolderId", item.localFolder.id)
                      scanResult?.localLibraryItem?.let {
                        put("localLibraryItem", JSObject(jacksonMapper.writeValueAsString(it)))
                      }
                      scanResult?.localMediaProgress?.let {
                        put("localMediaProgress", JSObject(jacksonMapper.writeValueAsString(it)))
                      }
                    }
            clientEventEmitter.onDownloadItemComplete(event)
            synchronized(this@DownloadItemManager) {
              downloadItemQueue.remove(item)
              DeviceManager.dbManager.removeDownloadItem(item.id)
            }
          }
        }
      } catch (e: Exception) {
        // The files are already in place, so leave the item queued for restoreQueue to rescan.
        AbsLogger.error(tag, "Could not finalize download item ${item.id}: ${e.message}")
      } finally {
        synchronized(this@DownloadItemManager) {
          finalizingItems.remove(item.id)
          notifyQueueChanged()
        }
      }
    }
  }

  private fun tryReserve(part: DownloadItemPart): Boolean {
    val staging = File(part.destinationPath)
    staging.parentFile?.mkdirs()
    val expectedSize = if (part.fileSize > 0L) part.fileSize else UNKNOWN_PART_RESERVATION_BYTES
    val remaining =
            (expectedSize - (staging.takeIf(File::exists)?.length() ?: 0L)).coerceAtLeast(0L)
    val required = if (part.isInternalStorage) remaining else remaining + expectedSize
    val key = storageKey(staging)
    val fs = statFsFor(staging)
    val headroom = min(MIN_FREE_SPACE_BYTES, fs.totalBytes / 20L)
    val alreadyReserved = reservations.filterKeys { storageKey(File(it)) == key }.values.sum()
    if (fs.availableBytes - alreadyReserved < required + headroom) return false
    reservations[part.destinationPath] = required
    return true
  }

  private fun hasAvailableSpace(part: DownloadItemPart): Boolean {
    val staging = File(part.destinationPath)
    val fs = statFsFor(staging)
    return fs.availableBytes >= min(MIN_FREE_SPACE_BYTES, fs.totalBytes / 20L)
  }

  private fun statFsFor(staging: File): StatFs {
    var directory = staging.parentFile ?: context.filesDir
    directory.mkdirs()
    while (!directory.exists()) directory = directory.parentFile ?: context.filesDir
    return StatFs(directory.absolutePath)
  }

  private fun storageKey(file: File): String =
          if (file.absolutePath.startsWith(context.filesDir.absolutePath)) "internal"
          else "external"

  @Synchronized
  private fun removeActivePart(part: DownloadItemPart) {
    noteDownloadEnd(part)
    activeCalls.remove(part.id)
    currentDownloadItemParts.remove(part)
  }

  private fun persist(item: DownloadItem, force: Boolean = false) {
    val now = System.currentTimeMillis()
    if (!force && now - (lastPersistTime[item.id] ?: 0L) < PERSIST_INTERVAL_MS) return
    lastPersistTime[item.id] = now
    DeviceManager.dbManager.saveDownloadItem(item)
  }

  private fun notifyQueueChanged() {
    clientEventEmitter.onQueueChanged(hasWork())
  }

  fun destroy() {
    activeCalls.values.forEach(InternalDownloadManager.DownloadHandle::cancel)
    activeCalls.clear()
    scope.cancel()
  }

  private fun getOrCreateFolder(root: DocumentFile, relativePath: String): DocumentFile? {
    var current = root
    relativePath.split('/').filter { it.isNotBlank() }.forEach { segment ->
      if (segment == "." || segment == "..") return null
      current = current.findFile(segment) ?: current.createDirectory(segment) ?: return null
    }
    return current
  }

  private fun findSharedStorageFile(part: DownloadItemPart): DocumentFile? {
    if (part.isInternalStorage) return null
    val root = DocumentFile.fromTreeUri(context, Uri.parse(part.localFolderUrl)) ?: return null
    var folder = root
    part.finalDestinationSubfolder.split('/').filter { it.isNotBlank() }.forEach { segment ->
      if (segment == "." || segment == "..") return null
      folder = folder.findFile(segment) ?: return null
    }
    val file = findDocumentByFilename(folder, part) ?: return null
    if (!file.isFile) return null
    if (part.fileSize > 0L && file.length() != part.fileSize) return null
    if (part.fileSize <= 0L && file.length() <= 0L) return null
    return file
  }

  private fun completeFromExistingInternalCover(
          item: DownloadItem,
          part: DownloadItemPart
  ): Boolean {
    if (!part.isInternalStorage || !part.serverPath.endsWith("/cover")) return false
    val file = File(part.finalDestinationPath)
    if (!file.isFile || file.length() <= 0L) return false
    if (part.fileSize > 0L && file.length() != part.fileSize) return false
    part.bytesDownloaded = file.length()
    part.progress = 100L
    part.reusedExistingFile = true
    AbsLogger.info(tag, "Reusing existing cover ${part.filename}")
    File(part.destinationPath).delete()
    completePart(item, part)
    clientEventEmitter.onDownloadItemPartUpdate(part)
    return true
  }

  private fun hasActiveDestinationConflict(part: DownloadItemPart): Boolean =
          currentDownloadItemParts.any { activePart ->
            activePart !== part &&
                    activePart.localFolderId == part.localFolderId &&
                    activePart.finalDestinationPath == part.finalDestinationPath
          }

  private fun leaveQueued(item: DownloadItem, part: DownloadItemPart) {
    if (!part.waitingForSpace) return
    part.waitingForSpace = false
    part.downloadId = null
    persist(item)
    clientEventEmitter.onDownloadItemPartUpdate(part)
  }

  private fun scanDestinationKey(item: DownloadItem): String =
          "${item.localFolder.id}:${item.itemFolderPath}"

  private fun finalizedFileExists(part: DownloadItemPart): Boolean {
    if (part.isInternalStorage) {
      val file = File(part.finalDestinationPath)
      return file.isFile &&
              if (part.fileSize > 0L) file.length() == part.fileSize else file.length() > 0L
    }
    part.completedDestinationUri?.let { uri ->
      try {
        val file = DocumentFile.fromSingleUri(context, Uri.parse(uri))
        if (file?.isFile == true && (part.fileSize <= 0L || file.length() == part.fileSize))
                return true
      } catch (e: Exception) {
        AbsLogger.error(tag, "Could not validate SAF file ${part.filename}: ${e.message}")
      }
    }
    return findSharedStorageFile(part) != null
  }

  /** Resets an unmoved part when recovery crosses a service-session boundary. */
  private fun resetPartForFreshDownload(part: DownloadItemPart): Boolean {
    val stagingFile = File(part.destinationPath)
    if (stagingFile.exists() && !stagingFile.delete()) {
      AbsLogger.error(tag, "Could not delete staging file ${part.filename}")
      part.failed = true
      return false
    }
    part.completed = false
    part.bytesDownloaded = 0L
    part.progress = 0L
    part.failed = false
    part.isMoving = false
    part.downloadId = null
    part.retryCount = 0
    part.authRetryCount = 0
    part.waitingForSpace = false
    part.reusedExistingFile = false
    return true
  }

  private fun findDocumentByFilename(folder: DocumentFile, part: DownloadItemPart): DocumentFile? {
    folder.findFile(part.filename)?.let {
      return it
    }
    val expectedBaseName = part.filename.substringBeforeLast('.')
    return folder.listFiles().firstOrNull { document ->
      document.name == part.filename ||
              document.fullName == part.filename ||
              (part.audioTrack != null &&
                      document.isFile &&
                      ((document.name ?: "").substringBeforeLast('.') == expectedBaseName ||
                              document.fullName.substringBeforeLast('.') == expectedBaseName))
    }
  }

  private fun mimeTypeFor(part: DownloadItemPart): String =
          part.audioTrack?.mimeType
                  ?: when (part.ebookFile?.ebookFormat?.lowercase()) {
                    "epub" -> "application/epub+zip"
                    "pdf" -> "application/pdf"
                    else -> "image/jpeg"
                  }

  /**
   * The URL for a part on the route in use right now. An item can wait in the queue for a long time and the
   * LAN can come or go meanwhile, so for the active server the address is taken when the part starts, not
   * when it was queued. A queued item of another saved server keeps its own (primary) address.
   */
  private fun serverUrl(item: DownloadItem, part: DownloadItemPart): String {
    val rawCover = if (part.serverPath.endsWith("/cover")) "?raw=1" else ""
    return "${serverBase(item)}${part.serverPath}$rawCover"
  }

  private fun serverBase(item: DownloadItem): String =
          if (item.serverConnectionConfigId == DeviceManager.serverConnectionConfigId) DeviceManager.serverAddress
          else item.serverAddress

  private fun cellularBlocked(): Boolean {
    val setting = DeviceManager.deviceData.deviceSettings?.downloadUsingCellular
    if (setting != DownloadUsingCellularSetting.NEVER) return false
    // Asked directly: the player service's own flag is only kept up to date while it is running
    return connectivityManager?.isActiveNetworkMetered == true
  }

  /**
   * Makes sure the route is fresh when a part starts: the stored one can be minutes old, and one missed
   * 1-second LAN check used to send a whole file through Cloudflare. A longer re-check runs when the LAN
   * isn't the route in use, at most once a minute so a book with many files isn't held up before each one.
   * Skipped on the main thread, where network calls aren't allowed.
   */
  @Volatile private var lastRouteRecheckAt = 0L

  private fun refreshRouteForDownload() {
    val config = DeviceManager.serverConnectionConfig ?: return
    if (config.localAddress.isNullOrEmpty() || EndpointResolver.isUsingLan(config)) return
    if (android.os.Looper.myLooper() == android.os.Looper.getMainLooper()) return
    val now = System.currentTimeMillis()
    if (now - lastRouteRecheckAt < 60_000L) return
    lastRouteRecheckAt = now
    try {
      EndpointResolver.resolve(config, force = true, probeTimeoutMs = 3000L)
    } catch (e: Exception) {
      AbsLogger.error(tag, "Route re-check before download failed: ${e.message}")
    }
  }

  // When each running part started and which route it was given, for the line written to Settings > Logs when it ends
  private class PartRun(val startedAt: Long, val route: String)
  private val partRuns = ConcurrentHashMap<String, PartRun>()

  /** Writes one line to Settings > Logs when a part starts: which route it got */
  private fun noteDownloadStart(part: DownloadItemPart, url: String) {
    val config = DeviceManager.serverConnectionConfig
    EndpointResolver.noteUse(config, url)
    val route = EndpointResolver.routeLabel(config, url)
    partRuns[part.id] = PartRun(System.currentTimeMillis(), route)
    AbsLogger.info(tag, "Download of \"${part.filename}\" started on the $route")
  }

  /** Writes the result line when a part ends: size, time, average speed and the route it used */
  private fun noteDownloadEnd(part: DownloadItemPart) {
    val run = partRuns.remove(part.id) ?: return
    val seconds = maxOf(1L, (System.currentTimeMillis() - run.startedAt) / 1000)
    val mb = part.bytesDownloaded / 1_048_576.0
    val state = if (part.completed) "finished" else if (part.failed) "FAILED" else "interrupted"
    AbsLogger.info(tag, "Download of \"${part.filename}\" $state: ${"%.1f".format(mb)} MB in ${seconds}s (${"%.1f".format(mb / seconds)} MB/s) on the ${run.route}")
  }

  private companion object {
    const val APP_MANAGED_DOWNLOAD_ID = -1L
    const val MAX_SIMULTANEOUS_DOWNLOADS = 3
    const val WATCH_INTERVAL_MS = 1_000L
    const val WAITING_INTERVAL_MS = 3_000L
    // Pauses while a server can't be reached: 2, 4, 8, 16, 32 and then 60 seconds
    const val FIRST_PAUSE_MS = 2_000L
    const val MAX_PAUSE_MS = 60_000L
    const val MAX_TRIES_WITHOUT_ANSWER = 30 // about half an hour
    // Only a fallback, for when the old login is let in again: a new login ends the pause at once
    const val LOGIN_PAUSE_MS = 5L * 60_000L
    const val STALL_TIMEOUT_MS = 60_000L
    const val MAX_RETRIES = 5
    const val MAX_AUTH_RETRIES = 2
    const val PERSIST_INTERVAL_MS = 2_000L
    // 5% of the storage has to stay free, but never more than this: 5% is 12 GB on a 256 GB phone
    const val MIN_FREE_SPACE_BYTES = 512L * 1024L * 1024L
    const val UNKNOWN_PART_RESERVATION_BYTES = 100L * 1024L * 1024L
  }
}
