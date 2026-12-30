package com.audiobookshelf.app.player

import android.content.Context
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.util.Base64
import com.audiobookshelf.app.data.BookMetadata
import com.audiobookshelf.app.data.LocalLibraryItem
import com.audiobookshelf.app.data.MediaProgress
import com.audiobookshelf.app.data.PlaybackSession
import com.audiobookshelf.app.device.DeviceManager
import com.audiobookshelf.app.plugins.AbsLogger
import com.audiobookshelf.app.server.ApiHandler
import com.fasterxml.jackson.databind.JsonNode
import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import com.google.android.exoplayer2.Player
import kotlin.concurrent.thread
import kotlin.math.floor

/** A book of a series. [sequence] is its number there as the server has it: "2", "2.5", "1-3", or nothing. */
data class SeriesBook(val libraryItemId: String, val title: String, val sequence: String?, val hasAudio: Boolean, val isFinished: Boolean) {
  /** The number it's sorted by, like parseFloat in the app's pages: 1 for "1-3" */
  val number: Double? = sequence?.let { Regex("^\\s*[+-]?(\\d+\\.?\\d*|\\.\\d+)").find(it) }?.value?.trim()?.toDoubleOrNull()

  /** Where it ends: 3 for "1-3", three books in one */
  val lastNumber: Double? = sequence?.let { Regex("^\\s*\\d+\\.?\\d*\\s*-\\s*(\\d+\\.?\\d*)\\s*$").find(it) }?.groupValues?.get(1)?.toDoubleOrNull() ?: number
}

object SeriesOrder {
  /** The server knows the whole series. Same rules as checkAutoplayNext() in AudioPlayer.vue. */
  fun nextOf(current: SeriesBook, series: List<SeriesBook>): SeriesBook? {
    val numbered = series.filter { it.number != null }
    // Without any numbers the order of the server is the order of the series
    val ordered = if (numbered.isEmpty()) series else numbered.sortedBy { it.number }
    val index = ordered.indexOfFirst { it.libraryItemId == current.libraryItemId }
    val here = current.number
    val after = if (index >= 0) ordered.drop(index + 1) else if (here != null) ordered.filter { it.number != null && it.number > here } else ordered
    return after.firstOrNull { it.hasAudio && !it.isFinished }
  }

  /**
   * Without the server only the downloaded books are known. If a whole number is missing in between, the next book isn't on
   * the phone. Then nothing starts: a later one would skip a book.
   */
  fun nextOnPhone(current: SeriesBook, downloaded: List<SeriesBook>): SeriesBook? {
    val here = current.number ?: return null
    var reached = current.lastNumber ?: here
    for (book in downloaded.filter { it.number != null && it.number > here }.sortedBy { it.number }) {
      if (book.number!! > floor(reached) + 1) return null
      if (book.hasAudio && !book.isFinished) return book
      reached = maxOf(reached, book.lastNumber ?: book.number)
    }
    return null
  }
}

/**
 * "Autoplay Next in Series": starts the next book of a series when one is over, with the screen on or off, with the server
 * and without it. A book that isn't on the phone never starts by itself over a cellular connection.
 *
 * It's done here and not in the app's pages because those sleep while the screen is off or another app is in front. They hear
 * that a book is over when the app is opened again, and would start the next one then.
 */
class NextInSeries(private val service: PlayerNotificationService, private val apiHandler: ApiHandler) {
  private val tag = "NextInSeries"
  private val mapper = jacksonObjectMapper()
  private val mainThread = Handler(Looper.getMainLooper())

  // The session that is over, while the next book is looked for
  @Volatile private var endedSessionId: String? = null
  private var wakeLock: PowerManager.WakeLock? = null

  private companion object {
    const val STAY_AWAKE_MS = 90_000L
    const val TRY_AGAIN_AFTER_MS = 10_000L
  }

  /** What the server says. [progress] is where the user is in the next book, also from other devices. */
  private class Answer(val next: SeriesBook?, val progress: MediaProgress?)

  /** A book is over. Called on the main thread. */
  fun start(ended: PlaybackSession) {
    if (ended.isPodcastEpisode || ended.libraryItemId.isNullOrEmpty() || endedSessionId == ended.id || !isTurnedOn()) return
    endedSessionId = ended.id
    stayAwake()
    look(ended, true)
  }

  /** Something else is opened, or the player is closed */
  fun cancel() {
    endedSessionId = null
    letSleep()
  }

  // The switch is on the NanoHive settings page, which saves for each user, see nhSettingsKey() in plugins/localStore.js.
  // Nothing here needs a NanoHive server.
  private fun isTurnedOn(): Boolean {
    val user = DeviceManager.serverConnectionConfig?.userId ?: DeviceManager.deviceData.getLastServerConnectionConfig()?.userId
    val saved = service.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE)
    val settings = saved.getString("nhSettings:$user", null) ?: saved.getString("nhSettings", null) ?: return false
    return try { mapper.readTree(settings).path("autoplaySeries").asBoolean(false) } catch (e: Exception) { false }
  }

  // Not if something else was started, the book was played once more, or it was paused: by hand, by a sleep timer, by
  // headphones that were pulled out. On the main thread only.
  private fun isStillWanted(ended: PlaybackSession): Boolean {
    val player = service.currentPlayer
    return endedSessionId == ended.id && service.currentPlaybackSession?.id == ended.id &&
            player.playbackState == Player.STATE_ENDED && player.playWhenReady
  }

  private fun look(ended: PlaybackSession, canTryAgain: Boolean) {
    thread(name = "NextInSeries") {
      safely(ended) {
        val downloads = DeviceManager.dbManager.getLocalLibraryItems("book").filter { it.libraryItemId != null }
        askServer(ended.libraryItemId!!, downloads) { answer ->
          safely(ended) {
            val next = if (answer != null) answer.next else nextOnPhone(ended, downloads)
            when {
              next != null -> play(ended, next, answer?.progress, downloads, canTryAgain)
              answer == null -> tryAgain(ended, canTryAgain, "the server doesn't answer, and the next book isn't among the downloads or can't be told for sure")
              else -> stop(ended, "the series has no further book that isn't finished")
            }
          }
        }
      }
    }
  }

  // On the threads of the network and of this class an error would close the app
  private fun safely(ended: PlaybackSession, run: () -> Unit) {
    try { run() } catch (e: Exception) { stop(ended, "error: $e") }
  }

  /** Null if there's no answer. Then only the downloads are left. */
  private fun askServer(libraryItemId: String, downloads: List<LocalLibraryItem>, cb: (Answer?) -> Unit) {
    if (!DeviceManager.isConnectedToServer || !DeviceManager.checkConnectivity(service)) return cb(null)

    apiHandler.getJson("/api/items/$libraryItemId") { item ->
      if (item == null) return@getJson cb(null)
      val series = item.path("media").path("metadata").path("series").path(0)
      val seriesId = series.path("id").asText("")
      if (seriesId.isEmpty()) return@getJson cb(Answer(null, null))

      val filter = "series." + Uri.encode(Base64.encodeToString(seriesId.toByteArray(), Base64.NO_WRAP))
      apiHandler.getJson("/api/libraries/${item.path("libraryId").asText()}/items?filter=$filter&limit=300") { list ->
        if (list == null) return@getJson cb(null)
        apiHandler.getJson("/api/me") { user ->
          val current = SeriesBook(libraryItemId, "", series.path("sequence").asText(null), true, true)
          cb(if (user == null) null else try { readAnswer(current, seriesId, list, user, downloads) } catch (e: Exception) { null })
        }
      }
    }
  }

  private fun readAnswer(current: SeriesBook, seriesId: String, list: JsonNode, user: JsonNode, downloads: List<LocalLibraryItem>): Answer {
    val progress = user.path("mediaProgress").filter { it.path("episodeId").asText("").isEmpty() }.associateBy { it.path("libraryItemId").asText() }
    val books = list.path("results").map { row ->
      val id = row.path("id").asText()
      val media = row.path("media")
      // Here "series" is the one that was asked for, not a list of all series of the book
      val series = media.path("metadata").path("series").let { if (it.isArray) it.find { s -> s.path("id").asText() == seriesId } else it }
      val hasAudio = media.path("numTracks").asInt() > 0 || media.path("audioFiles").size() > 0 || media.path("tracks").size() > 0
      SeriesBook(id, media.path("metadata").path("title").asText(""), series?.path("sequence")?.asText(null), hasAudio, isFinished(progress[id], downloads.find { it.libraryItemId == id }))
    }
    val next = SeriesOrder.nextOf(current, books)
    return Answer(next, next?.let { progress[it.libraryItemId] }?.let { toProgress(it) })
  }

  // Finished without a connection, the server may not know it yet
  private fun isFinished(onServer: JsonNode?, download: LocalLibraryItem?): Boolean {
    val onPhone = download?.let { DeviceManager.dbManager.getLocalMediaProgress(it.id) }
    if (onPhone != null && onPhone.lastUpdate > (onServer?.path("lastUpdate")?.asLong() ?: 0L)) return onPhone.isFinished
    return onServer?.path("isFinished")?.asBoolean() == true
  }

  private fun toProgress(node: JsonNode): MediaProgress? = try { mapper.treeToValue(node, MediaProgress::class.java) } catch (e: Exception) { null }

  private fun nextOnPhone(ended: PlaybackSession, downloads: List<LocalLibraryItem>): SeriesBook? {
    val series = ((ended.localLibraryItem?.media?.metadata ?: ended.mediaMetadata) as? BookMetadata)?.series?.firstOrNull() ?: return null
    val books = downloads.mapNotNull { item ->
      val inSeries = (item.media.metadata as? BookMetadata)?.series?.find { it.id == series.id } ?: return@mapNotNull null
      SeriesBook(item.libraryItemId!!, item.title, inSeries.sequence, item.media.getAudioTracks().isNotEmpty(), isFinished(null, item))
    }
    return SeriesOrder.nextOnPhone(SeriesBook(ended.libraryItemId!!, "", series.sequence, true, true), books)
  }

  private fun play(ended: PlaybackSession, next: SeriesBook, progress: MediaProgress?, downloads: List<LocalLibraryItem>, canTryAgain: Boolean) {
    val download = downloads.find { it.libraryItemId == next.libraryItemId && it.hasTracks(service, null) }
    if (download != null) {
      bringUpToDate(download, progress)
      val session = download.getPlaybackSession(null, service.getDeviceInfo())
      mainThread.post { begin(ended, session, "from the phone") }
      return
    }
    if (DeviceManager.isOnCellular(service)) return stop(ended, "\"${next.title}\" isn't on the phone, and a book never starts to stream by itself over a cellular connection")

    mainThread.post {
      if (!isStillWanted(ended)) return@post giveUp(ended)
      apiHandler.playLibraryItem(next.libraryItemId, null, service.getPlayItemRequestPayload(false)) { session ->
        if (session == null) tryAgain(ended, canTryAgain, "the server didn't start \"${next.title}\"")
        else mainThread.post { begin(ended, session, "as a stream") }
      }
    }
  }

  // The next book may have been started on another device. Nobody is there to be asked which position to keep, so the
  // downloaded one goes on from the newer one.
  private fun bringUpToDate(download: LocalLibraryItem, onServer: MediaProgress?) {
    if (onServer == null || download.serverConnectionConfigId != DeviceManager.serverConnectionConfig?.id) return
    val onPhone = DeviceManager.dbManager.getLocalMediaProgress(download.id)
    if (onPhone != null && onPhone.lastUpdate >= onServer.lastUpdate) return
    val newer = onPhone?.also { it.updateFromServerMediaProgress(onServer) } ?: download.createLocalMediaProgress(onServer, null)
    DeviceManager.dbManager.saveLocalMediaProgress(newer)
    service.clientEventEmitter?.onLocalMediaProgressUpdate(newer)
  }

  private fun begin(ended: PlaybackSession, next: PlaybackSession, how: String) {
    if (!isStillWanted(ended)) return giveUp(ended)
    endedSessionId = null
    AbsLogger.info(tag, "Playing the next book of the series, $how: \"${next.displayTitle}\"")
    service.clientEventEmitter?.onPlayingNextInSeries(next.displayTitle ?: "")

    // Until it plays. After that the sound keeps the phone awake.
    stayAwake()
    service.sleepTimerManager.goOnWith(next.id)
    val speed = service.currentPlayer.playbackParameters.speed
    service.mediaProgressSyncer.stop {
      PlayerListener.lazyIsPlaying = false
      mainThread.post { service.preparePlayer(next, true, speed) }
    }
  }

  private fun tryAgain(ended: PlaybackSession, canTryAgain: Boolean, why: String) {
    if (!canTryAgain || !DeviceManager.checkConnectivity(service)) return stop(ended, why)
    mainThread.postDelayed({ if (isStillWanted(ended)) look(ended, false) else giveUp(ended) }, TRY_AGAIN_AFTER_MS)
  }

  private fun stop(ended: PlaybackSession, why: String) {
    if (endedSessionId == ended.id) AbsLogger.info(tag, "Not playing a next book: $why")
    giveUp(ended)
  }

  // A late answer must not end the search that belongs to a book after this one
  private fun giveUp(ended: PlaybackSession) {
    if (endedSessionId == ended.id) cancel()
  }

  // The phone may go to sleep as soon as the sound of a book is over, in the middle of looking for the next one
  private fun stayAwake() {
    try {
      val lock = wakeLock ?: (service.getSystemService(Context.POWER_SERVICE) as PowerManager)
              .newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "audiobookshelf:nextInSeries")
              .also { it.setReferenceCounted(false); wakeLock = it }
      lock.acquire(STAY_AWAKE_MS)
    } catch (e: Exception) {
      AbsLogger.error(tag, "Could not keep the phone awake: $e")
    }
  }

  private fun letSleep() {
    try { wakeLock?.release() } catch (e: Exception) { AbsLogger.error(tag, "Could not let the phone sleep: $e") }
  }
}
