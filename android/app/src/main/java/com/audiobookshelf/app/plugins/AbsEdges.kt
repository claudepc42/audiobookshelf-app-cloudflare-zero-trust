package com.audiobookshelf.app.plugins

import android.content.Context
import android.content.res.Configuration
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.view.View
import androidx.core.graphics.ColorUtils
import androidx.core.view.WindowCompat
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

/**
 * The strips behind the status bar and the gesture bar. MainActivity gives the page margins there, so what you see behind the
 * bars is not the page but what lies under it. An interface with colors of its own says here which ones they get, see
 * interface/loader/edges.js.
 */
@CapacitorPlugin(name = "AbsEdges")
class AbsEdges : Plugin() {
  private val saved by lazy { context.getSharedPreferences("AbsEdges", Context.MODE_PRIVATE) }

  private fun again() {
    if (saved.contains("top")) fill(saved.getInt("top", 0), saved.getInt("bottom", 0), if (saved.contains("dark")) saved.getBoolean("dark", false) else null)
  }

  // The colors of last time, before the page can say anything
  override fun load() = again()

  // When the phone is turned, the plugin for the status bar makes the clock white, whatever is behind it
  override fun handleOnConfigurationChanged(newConfig: Configuration) {
    super.handleOnConfigurationChanged(newConfig)
    again()
  }

  private fun colorOf(text: String?) = try { Color.parseColor(text) } catch (e: Exception) { null }
  private fun isLight(color: Int) = ColorUtils.calculateLuminance(color) > 0.4

  @PluginMethod
  fun paint(call: PluginCall) {
    val top = colorOf(call.getString("top"))
    val bottom = colorOf(call.getString("bottom"))
    if (top == null || bottom == null) {
      call.reject("Not a color")
      return
    }
    // Whether the clock has to be dark. Without it the color decides
    val dark = call.getBoolean("dark")
    saved.edit().putInt("top", top).putInt("bottom", bottom).apply { if (dark == null) remove("dark") else putBoolean("dark", dark) }.apply()
    fill(top, bottom, dark)
    call.resolve()
  }

  private fun fill(top: Int, bottom: Int, dark: Boolean?) {
    bridge.executeOnMainThread {
      // The upper half in one color and the lower half in the other. Where they meet, the page lies over it
      (bridge.webView.parent as? View)?.background = GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, intArrayOf(top, top, bottom, bottom))
      activity.window.let { window ->
        // Up to Android 14 the bars are filled themselves
        @Suppress("DEPRECATION")
        window.statusBarColor = top
        @Suppress("DEPRECATION")
        window.navigationBarColor = bottom
        WindowCompat.getInsetsController(window, window.decorView).apply {
          isAppearanceLightStatusBars = dark ?: isLight(top)
          isAppearanceLightNavigationBars = isLight(bottom)
        }
      }
    }
  }
}
