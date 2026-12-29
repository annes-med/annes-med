package dz.yawmi.homewidget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Today's tasks, the next prayer and the day counter. The app writes the days ahead; the widget picks today's. */
class TodayWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    val views = render(context)
    ids.forEach { manager.updateAppWidget(it, views) }
  }

  companion object {
    private const val STORE = "yawmi-widget"
    private val LINES = intArrayOf(R.id.line1, R.id.line2, R.id.line3, R.id.line4, R.id.line5)

    fun ids(context: Context): IntArray =
      AppWidgetManager.getInstance(context).getAppWidgetIds(ComponentName(context, TodayWidget::class.java))

    fun save(context: Context, json: String) {
      context.getSharedPreferences(STORE, Context.MODE_PRIVATE).edit().putString("data", json).apply()
      val ids = ids(context)
      if (ids.isNotEmpty()) AppWidgetManager.getInstance(context).updateAppWidget(ids, render(context))
      AppsWidget.refresh(context)
    }

    private fun data(context: Context): JSONObject =
      try { JSONObject(context.getSharedPreferences(STORE, Context.MODE_PRIVATE).getString("data", null) ?: "{}") } catch (e: Exception) { JSONObject() }

    /** Null when the app has not been opened for two weeks. */
    fun today(context: Context): JSONObject? =
      data(context).optJSONObject("days")?.optJSONObject(SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date()))

    fun nextPrayer(context: Context): JSONObject? {
      val prayers = data(context).optJSONArray("prayers") ?: return null
      return (0 until prayers.length()).map { prayers.getJSONObject(it) }.firstOrNull { it.getLong("at") > System.currentTimeMillis() }
    }

    private fun render(context: Context): RemoteViews {
      val views = RemoteViews(context.packageName, R.layout.yawmi_widget)
      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
        views.setOnClickPendingIntent(R.id.root, PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
      }
      val day = today(context)

      val texts = ArrayList<String>()
      if (day == null) {
        texts.add("افتح يومي باش يتجدد")
      } else {
        views.setTextViewText(R.id.date, day.optString("date"))
        val tasks = day.optJSONArray("tasks")
        val count = tasks?.length() ?: 0
        // The last line says how many did not fit
        val shown = if (count > LINES.size) LINES.size - 1 else count
        for (i in 0 until shown) texts.add(tasks!!.getString(i))
        if (count > shown) texts.add("و ${count - shown} أخرى")
        if (count == 0) texts.add(day.optString("empty"))
      }
      LINES.forEachIndexed { i, id ->
        views.setViewVisibility(id, if (i < texts.size) View.VISIBLE else View.GONE)
        if (i < texts.size) views.setTextViewText(id, texts[i])
      }

      views.setTextViewText(R.id.beast, day?.optString("beast") ?: "")

      val next = nextPrayer(context)?.optString("text") ?: ""
      views.setTextViewText(R.id.prayer, next)
      views.setViewVisibility(R.id.prayer, if (next.isEmpty()) View.GONE else View.VISIBLE)
      return views
    }
  }
}
