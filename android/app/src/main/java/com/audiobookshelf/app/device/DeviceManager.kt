package com.audiobookshelf.app.device

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.util.Log
import com.audiobookshelf.app.MediaPlayerWidget
import com.audiobookshelf.app.NanoHiveMediaPlayerWidget
import com.audiobookshelf.app.data.*
import com.audiobookshelf.app.managers.DbManager
import com.audiobookshelf.app.player.PlayerNotificationService
import com.audiobookshelf.app.updateAppWidget
import com.audiobookshelf.app.updateNanoHiveAppWidget

/** Interface for widget event handling. */
interface WidgetEventEmitter {
  /**
   * Called when the player state changes.
   * @param pns The PlayerNotificationService instance.
   */
  fun onPlayerChanged(pns: PlayerNotificationService)

  /** Called when the player is closed. */
  fun onPlayerClosed()
}

/** Singleton object for managing device-related operations. */
object DeviceManager {
  const val tag = "DeviceManager"

  val dbManager: DbManager = DbManager()
  var deviceData: DeviceData = dbManager.getDeviceData()
  var serverConnectionConfig: ServerConnectionConfig? = null

  val serverConnectionConfigId get() = serverConnectionConfig?.id ?: ""
  val serverConnectionConfigName get() = serverConnectionConfig?.name ?: ""
  val serverConnectionConfigString get() = serverConnectionConfig?.name ?: "No server connection"
  val serverAddress
    get() = EndpointResolver.addressFor(serverConnectionConfig)
  val serverUserId
    get() = serverConnectionConfig?.userId ?: ""
  val token
    get() = serverConnectionConfig?.token ?: ""
  val serverVersion get() = serverConnectionConfig?.version ?: ""
  val isConnectedToServer
    get() = serverConnectionConfig != null

  var widgetUpdater: WidgetEventEmitter? = null

  // Cached alongside every real widget update in initializeWidgetUpdater below,
  // so a purely cosmetic refresh (e.g. AbsWidgetUpdater.refresh(), triggered
  // when the NH UI Glass Effect Tuner's widget-opacity slider changes) can
  // redraw both widgets with their last real content instead of needing a
  // live PlayerNotificationService reference just to repaint a color.
  var lastWidgetIsPlaying = false
  var lastWidgetIsAppClosed = true

  /**
   * Redraws both widgets (stock + NanoHive) for every currently-placed
   * instance, using the last known playback state — used for cosmetic-only
   * refreshes that aren't triggered by an actual playback change.
   */
  fun refreshWidgets(context: Context) {
    redrawWidgets(context, deviceData.lastPlaybackSession, lastWidgetIsPlaying, lastWidgetIsAppClosed)
  }

  /** Redraws every placed instance of both widgets (stock and NanoHive) with the given state */
  private fun redrawWidgets(context: Context, playbackSession: PlaybackSession?, isPlaying: Boolean, isAppClosed: Boolean) {
    val appWidgetManager = AppWidgetManager.getInstance(context)

    val componentName = ComponentName(context, MediaPlayerWidget::class.java)
    for (widgetId in appWidgetManager.getAppWidgetIds(componentName)) {
      updateAppWidget(context, appWidgetManager, widgetId, playbackSession, isPlaying, isAppClosed)
    }

    val nhComponentName = ComponentName(context, NanoHiveMediaPlayerWidget::class.java)
    for (widgetId in appWidgetManager.getAppWidgetIds(nhComponentName)) {
      updateNanoHiveAppWidget(context, appWidgetManager, widgetId, playbackSession, isPlaying, isAppClosed)
    }
  }

  /**
   * Forgets the last playback session and redraws the widgets: after a logout or a server switch they
   * kept showing the previous user's book.
   */
  fun clearLastPlaybackSession(context: Context) {
    if (deviceData.lastPlaybackSession == null) return
    deviceData.lastPlaybackSession = null
    dbManager.saveDeviceData(deviceData)
    lastWidgetIsPlaying = false
    lastWidgetIsAppClosed = true
    redrawWidgets(context, null, false, true)
  }

  init {
    Log.d(tag, "Device Manager Singleton invoked")

    // Initialize new sleep timer settings and shake sensitivity added in v0.9.61
    if (deviceData.deviceSettings?.autoSleepTimerStartTime == null ||
                    deviceData.deviceSettings?.autoSleepTimerEndTime == null
    ) {
      deviceData.deviceSettings?.autoSleepTimerStartTime = "22:00"
      deviceData.deviceSettings?.autoSleepTimerEndTime = "06:00"
      deviceData.deviceSettings?.sleepTimerLength = 900000L
    }
    if (deviceData.deviceSettings?.shakeSensitivity == null) {
      deviceData.deviceSettings?.shakeSensitivity = ShakeSensitivitySetting.MEDIUM
    }
    // Initialize auto sleep timer auto rewind added in v0.9.64
    if (deviceData.deviceSettings?.autoSleepTimerAutoRewindTime == null) {
      deviceData.deviceSettings?.autoSleepTimerAutoRewindTime = 300000L // 5 minutes
    }
    // Initialize sleep timer almost done chime added in v0.9.81
    if (deviceData.deviceSettings?.enableSleepTimerAlmostDoneChime == null) {
      deviceData.deviceSettings?.enableSleepTimerAlmostDoneChime = false
    }

    // Language added in v0.9.69
    if (deviceData.deviceSettings?.languageCode == null) {
      deviceData.deviceSettings?.languageCode = "en-us"
    }

    if (deviceData.deviceSettings?.downloadUsingCellular == null) {
      deviceData.deviceSettings?.downloadUsingCellular = DownloadUsingCellularSetting.ALWAYS
    }

    if (deviceData.deviceSettings?.streamingUsingCellular == null) {
      deviceData.deviceSettings?.streamingUsingCellular = StreamingUsingCellularSetting.ALWAYS
    }
    if (deviceData.deviceSettings?.androidAutoBrowseLimitForGrouping == null) {
      deviceData.deviceSettings?.androidAutoBrowseLimitForGrouping = 100
    }
    if (deviceData.deviceSettings?.androidAutoBrowseSeriesSequenceOrder == null) {
      deviceData.deviceSettings?.androidAutoBrowseSeriesSequenceOrder =
              AndroidAutoBrowseSeriesSequenceOrderSetting.ASC
    }
  }

  /**
   * Encodes the given ID to a Base64 string.
   * @param id The ID to encode.
   * @return The Base64 encoded string.
   */
  fun getBase64Id(id: String): String {
    return android.util.Base64.encodeToString(
            id.toByteArray(),
            android.util.Base64.URL_SAFE or android.util.Base64.NO_WRAP
    )
  }

  /**
   * Retrieves the server connection configuration for the given ID.
   * @param id The ID of the server connection configuration.
   * @return The ServerConnectionConfig instance or null if not found.
   */
  fun getServerConnectionConfig(id: String?): ServerConnectionConfig? {
    return id?.let { deviceData.serverConnectionConfigs.find { it.id == id } }
  }

  /**
   * Check if the currently connected server version is >= compareVersion
   * Abs server only uses major.minor.patch
   * Note: Version is returned in Abs auth payloads starting v2.6.0
   * Note: Version is saved with the server connection config starting after v0.9.81
   *
   * @example
   * serverVersion=2.25.1
   * isServerVersionGreaterThanOrEqualTo("2.26.0") = false
   *
   * serverVersion=2.26.1
   * isServerVersionGreaterThanOrEqualTo("2.26.0") = true
   */
  fun isServerVersionGreaterThanOrEqualTo(compareVersion:String):Boolean {
    if (serverVersion == "") return false
    if (compareVersion == "") return true

    val serverVersionParts = serverVersion.split(".").map { it.toIntOrNull() ?: 0 }
    val compareVersionParts = compareVersion.split(".").map { it.toIntOrNull() ?: 0 }

    // Compare major, minor, and patch components
    for (i in 0 until maxOf(serverVersionParts.size, compareVersionParts.size)) {
      val serverVersionComponent = serverVersionParts.getOrElse(i) { 0 }
      val compareVersionComponent = compareVersionParts.getOrElse(i) { 0 }

      if (serverVersionComponent < compareVersionComponent) {
        return false // Server version is less than compareVersion
      } else if (serverVersionComponent > compareVersionComponent) {
        return true // Server version is greater than compareVersion
      }
    }

    return true // versions are equal in major, minor, and patch
  }

  /**
   * Checks the network connectivity status.
   * @param ctx The context to use for checking connectivity.
   * @return True if connected to the internet, false otherwise.
   */
  fun checkConnectivity(ctx: Context): Boolean {
    val connectivityManager =
            ctx.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    val capabilities = connectivityManager.getNetworkCapabilities(connectivityManager.activeNetwork)
    if (capabilities != null) {
      if (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) {
        Log.i("Internet", "NetworkCapabilities.TRANSPORT_CELLULAR")
        return true
      } else if (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) {
        Log.i("Internet", "NetworkCapabilities.TRANSPORT_WIFI")
        return true
      } else if (capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) {
        Log.i("Internet", "NetworkCapabilities.TRANSPORT_ETHERNET")
        return true
      }
    }
    return false
  }

  /** True if the phone is on mobile data only. */
  fun isOnCellular(ctx: Context): Boolean {
    val connectivityManager =
            ctx.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    val capabilities =
            connectivityManager.getNetworkCapabilities(connectivityManager.activeNetwork)
                    ?: return false
    return capabilities.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) &&
            !capabilities.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) &&
            !capabilities.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)
  }

  /**
   * Sets the last playback session.
   * @param playbackSession The playback session to set.
   */
  fun setLastPlaybackSession(playbackSession: PlaybackSession) {
    deviceData.lastPlaybackSession = playbackSession
    dbManager.saveDeviceData(deviceData)
  }

  /**
   * Initializes the widget updater.
   * @param context The context to use for initializing the widget updater.
   */
  fun initializeWidgetUpdater(context: Context) {
    Log.d(tag, "Initializing widget updater")
    widgetUpdater =
            (object : WidgetEventEmitter {
              override fun onPlayerChanged(pns: PlayerNotificationService) {
                val isPlaying = pns.currentPlayer.isPlaying
                lastWidgetIsPlaying = isPlaying
                lastWidgetIsAppClosed = PlayerNotificationService.isClosed

                val liveSession = pns.getCurrentPlaybackSessionCopy()
                if (liveSession != null) {
                  // The service's own session only knows where playback started; the player knows
                  // where it is now. Without this the widget's progress bar and times stayed frozen.
                  liveSession.currentTime = pns.getCurrentTimeSeconds()
                  if (!isPlaying) {
                    // Remember the position for the redraws that happen without the service
                    // (closed, widget refresh, after a reboot)
                    deviceData.lastPlaybackSession = liveSession
                    dbManager.saveDeviceData(deviceData)
                  }
                }
                // The service has no session once it's destroyed (e.g. app removed from recents after
                // the player was closed) — keep showing the last book instead of "Unknown"
                val playbackSession = liveSession ?: deviceData.lastPlaybackSession

                redrawWidgets(context, playbackSession, isPlaying, PlayerNotificationService.isClosed)
              }

              override fun onPlayerClosed() {
                lastWidgetIsPlaying = false
                lastWidgetIsAppClosed = PlayerNotificationService.isClosed

                redrawWidgets(context, deviceData.lastPlaybackSession, false, PlayerNotificationService.isClosed)
              }
            })
  }
}
