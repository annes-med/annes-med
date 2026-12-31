package dz.yawmi.homewidget

import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.net.Uri
import android.os.Build
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

class HomeWidgetModule : Module() {
  private val context: Context
    get() = appContext.reactContext?.applicationContext ?: throw Exceptions.ReactContextLost()

  private fun widget(kind: String) = if (kind == "apps") AppsWidget::class.java else TodayWidget::class.java

  override fun definition() = ModuleDefinition {
    Name("HomeWidget")

    Function("save") { json: String -> TodayWidget.save(context, json) }

    Function("placed") { kind: String ->
      AppWidgetManager.getInstance(context).getAppWidgetIds(ComponentName(context, widget(kind))).isNotEmpty()
    }

    Function("pin") { kind: String ->
      val manager = AppWidgetManager.getInstance(context)
      if (Build.VERSION.SDK_INT >= 26 && manager.isRequestPinAppWidgetSupported) {
        manager.requestPinAppWidget(ComponentName(context, widget(kind)), null, null)
      } else {
        false
      }
    }

    AsyncFunction("apps") {
      val folder = File(context.cacheDir, "app-icons").apply { mkdirs() }
      Apps.all(context).map { app ->
        // The name changes when the app is updated, and its icon perhaps with it
        val stamp = File(app.info.activityInfo.applicationInfo.sourceDir ?: "").lastModified()
        val file = File(folder, "${app.id.replace('/', '_')}-$stamp.png")
        if (!file.exists()) file.outputStream().use { Apps.icon(context, app, 132, false).compress(Bitmap.CompressFormat.PNG, 100, it) }
        mapOf("id" to app.id, "name" to Apps.label(context, app), "group" to app.group, "locked" to app.locked, "icon" to Uri.fromFile(file).toString())
      }
    }

    Function("setGroup") { id: String, group: String ->
      Apps.setGroup(context, id.substringBefore('/'), group)
      AppsWidget.refresh(context)
    }

    Function("setLocked") { id: String, on: Boolean ->
      Apps.setLocked(context, id.substringBefore('/'), on)
      AppsWidget.refresh(context)
    }

    Function("alerts") { Alerts.state(context) }

    Function("settings") { page: String, channel: String? -> Alerts.open(context, page, channel) }

    Function("startLink") {
      val intent = appContext.currentActivity?.intent
      if (intent == null || intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) null else intent.dataString
    }

    Function("open") { id: String ->
      ComponentName.unflattenFromString(id)?.let { context.startActivity(OpenActivity.intent(context, it)) }
    }
  }
}
