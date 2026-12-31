package dz.yawmi.homewidget

import android.app.ActivityManager
import android.app.AlarmManager
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings

/** What on this phone can keep an alert from ringing, and the settings that change it. */
object Alerts {
  /** Phones that stop apps on their own; the page where one is let to start by itself. */
  private val autostart = listOf(
    "com.miui.securitycenter" to "com.miui.permcenter.autostart.AutoStartManagementActivity",
    "com.coloros.safecenter" to "com.coloros.safecenter.permission.startup.StartupAppListActivity",
    "com.coloros.safecenter" to "com.coloros.safecenter.startupapp.StartupAppListActivity",
    "com.oppo.safe" to "com.oppo.safe.permission.startup.StartupAppListActivity",
    "com.vivo.permissionmanager" to "com.vivo.permissionmanager.activity.BgStartUpManagerActivity",
    "com.iqoo.secure" to "com.iqoo.secure.ui.phoneoptimize.AddWhiteListActivity",
    "com.huawei.systemmanager" to "com.huawei.systemmanager.startupmgr.ui.StartupNormalAppListActivity",
    "com.hihonor.systemmanager" to "com.hihonor.systemmanager.startupmgr.ui.StartupNormalAppListActivity",
    "com.transsion.phonemaster" to "com.cyin.himgr.autostart.AutoStartActivity",
  )
  private val strict = setOf("xiaomi", "redmi", "poco", "oppo", "realme", "oneplus", "vivo", "iqoo", "huawei", "honor", "infinix", "tecno", "itel")

  fun state(context: Context): Map<String, Any> {
    val audio = context.getSystemService(AudioManager::class.java)
    val power = context.getSystemService(PowerManager::class.java)
    val alarms = context.getSystemService(AlarmManager::class.java)
    val notes = context.getSystemService(NotificationManager::class.java)
    val activity = context.getSystemService(ActivityManager::class.java)
    return mapOf(
      "silent" to (audio.ringerMode != AudioManager.RINGER_MODE_NORMAL || audio.getStreamVolume(AudioManager.STREAM_NOTIFICATION) == 0),
      "alarmMuted" to (audio.getStreamVolume(AudioManager.STREAM_ALARM) == 0),
      "quiet" to (notes.currentInterruptionFilter > NotificationManager.INTERRUPTION_FILTER_ALL),
      "battery" to power.isIgnoringBatteryOptimizations(context.packageName),
      "restricted" to (Build.VERSION.SDK_INT >= 28 && activity.isBackgroundRestricted),
      "exact" to (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()),
      "brand" to Build.MANUFACTURER,
      "strict" to (Build.MANUFACTURER.lowercase() in strict || Build.BRAND.lowercase() in strict),
    )
  }

  private fun go(context: Context, intent: Intent) =
    runCatching { context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }.isSuccess

  /** Opens a page of the phone's settings, or the app's own page when this phone has no such page. */
  fun open(context: Context, page: String, channel: String?) {
    val app = Uri.parse("package:${context.packageName}")
    val done = when (page) {
      "battery" -> go(context, Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, app))
      "sound" -> go(context, Intent(Settings.ACTION_SOUND_SETTINGS))
      "exact" -> Build.VERSION.SDK_INT >= 31 && go(context, Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, app))
      "channel" -> channel != null && go(
        context,
        Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
          .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
          .putExtra(Settings.EXTRA_CHANNEL_ID, channel),
      )
      "autostart" -> autostart.any { (pkg, name) -> go(context, Intent().setComponent(ComponentName(pkg, name))) }
      else -> false
    }
    if (!done) go(context, Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app))
  }
}
