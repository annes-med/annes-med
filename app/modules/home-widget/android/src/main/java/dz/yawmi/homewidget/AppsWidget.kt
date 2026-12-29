package dz.yawmi.homewidget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import java.util.Calendar

/** The phone's apps in glass tabs, with the clock, the next prayer and today's tasks above them. */
class AppsWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = ids.forEach { show(context, manager, it) }

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) = show(context, manager, id)

  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != ACTION_SHOW) return super.onReceive(context, intent)
    val tab = intent.getStringExtra("tab")?.takeIf { it in Apps.GROUPS } ?: return
    context.getSharedPreferences(STORE, Context.MODE_PRIVATE).edit().putString("tab", tab).putInt("page", intent.getIntExtra("page", 0)).apply()
    refresh(context)
  }

  companion object {
    private const val STORE = "yawmi-board"
    private const val ACTION_SHOW = "dz.yawmi.homewidget.SHOW"
    private const val FLAGS = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    private const val COLUMNS = 4
    private val DAYS = arrayOf("الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت")

    private val NAMES = arrayOf("دركا", "تواصل", "خدمة", "ترفيه", "أدوات")
    private val ICONS = intArrayOf(R.drawable.yawmi_ic_now, R.drawable.yawmi_ic_talk, R.drawable.yawmi_ic_work, R.drawable.yawmi_ic_fun, R.drawable.yawmi_ic_tool)
    private val TABS = intArrayOf(R.id.tab0, R.id.tab1, R.id.tab2, R.id.tab3, R.id.tab4)
    private val TAB_ICONS = intArrayOf(R.id.tab0_icon, R.id.tab1_icon, R.id.tab2_icon, R.id.tab3_icon, R.id.tab4_icon)
    private val TAB_NAMES = intArrayOf(R.id.tab0_name, R.id.tab1_name, R.id.tab2_name, R.id.tab3_name, R.id.tab4_name)
    private val ROWS = intArrayOf(R.id.row0, R.id.row1, R.id.row2)
    private val APPS = intArrayOf(R.id.app0, R.id.app1, R.id.app2, R.id.app3, R.id.app4, R.id.app5, R.id.app6, R.id.app7, R.id.app8, R.id.app9, R.id.app10, R.id.app11)
    private val APP_ICONS = intArrayOf(R.id.app0_icon, R.id.app1_icon, R.id.app2_icon, R.id.app3_icon, R.id.app4_icon, R.id.app5_icon, R.id.app6_icon, R.id.app7_icon, R.id.app8_icon, R.id.app9_icon, R.id.app10_icon, R.id.app11_icon)
    private val APP_NAMES = intArrayOf(R.id.app0_name, R.id.app1_name, R.id.app2_name, R.id.app3_name, R.id.app4_name, R.id.app5_name, R.id.app6_name, R.id.app7_name, R.id.app8_name, R.id.app9_name, R.id.app10_name, R.id.app11_name)

    fun ids(context: Context): IntArray =
      AppWidgetManager.getInstance(context).getAppWidgetIds(ComponentName(context, AppsWidget::class.java))

    fun refresh(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      ids(context).forEach { show(context, manager, it) }
    }

    private fun show(context: Context, manager: AppWidgetManager, id: Int) {
      // Held upright, a widget gets its narrowest width and its tallest height
      val height = manager.getAppWidgetOptions(id)?.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT) ?: 0
      manager.updateAppWidget(id, render(context, if (height > 0) height else 400))
    }

    private fun tasksText(n: Int) = when (n) {
      0 -> "ما بقات مهمة"
      1 -> "بقات مهمة"
      2 -> "بقاو مهمتين"
      in 3..10 -> "بقاو $n مهام"
      else -> "بقاو $n مهمة"
    }

    fun render(context: Context, height: Int): RemoteViews {
      val state = context.getSharedPreferences(STORE, Context.MODE_PRIVATE)
      val tab = state.getString("tab", null)?.takeIf { it in Apps.GROUPS } ?: Apps.GROUPS[0]
      val views = RemoteViews(context.packageName, R.layout.yawmi_apps)

      // What fits: the clock, tabs and search bar take 220, a row of apps needs 78
      val bar = height >= 300
      val rows = ((height - (if (bar) 220 else 166)) / 78).coerceIn(1, ROWS.size)
      views.setViewVisibility(R.id.bar, if (bar) View.VISIBLE else View.GONE)
      ROWS.forEachIndexed { i, id -> views.setViewVisibility(id, if (i < rows) View.VISIBLE else View.GONE) }

      val now = Calendar.getInstance()
      views.setTextViewText(R.id.board_date, "${DAYS[now.get(Calendar.DAY_OF_WEEK) - 1]} ${now.get(Calendar.DAY_OF_MONTH)}")
      val day = TodayWidget.today(context)
      line(views, R.id.board_beast, day?.optString("beast"))
      line(views, R.id.board_prayer, TodayWidget.nextPrayer(context)?.optString("short"))
      line(views, R.id.board_tasks, day?.optJSONArray("tasks")?.let { tasksText(it.length()) })
      views.setOnClickPendingIntent(R.id.top, link(context, "yawmi://today"))
      views.setOnClickPendingIntent(R.id.search, link(context, "yawmi://apps"))
      views.setOnClickPendingIntent(R.id.mic, link(context, "yawmi://voice"))

      Apps.GROUPS.forEachIndexed { i, group ->
        val on = group == tab
        views.setInt(TABS[i], "setBackgroundResource", if (on) R.drawable.yawmi_key else 0)
        views.setImageViewResource(TAB_ICONS[i], ICONS[i])
        views.setInt(TAB_ICONS[i], "setColorFilter", if (on) Color.WHITE else 0xFFC9C2EC.toInt())
        views.setTextViewText(TAB_NAMES[i], NAMES[i])
        views.setTextColor(TAB_NAMES[i], if (on) Color.WHITE else 0xFFC9C2EC.toInt())
        views.setOnClickPendingIntent(TABS[i], turnTo(context, group, 0))
      }

      val size = rows * COLUMNS
      val all = Apps.of(context, tab)
      val pages = maxOf(1, (all.size + size - 1) / size)
      val page = state.getInt("page", 0) % pages
      val shown = all.drop(page * size).take(size)
      val pixels = (54 * context.resources.displayMetrics.density).toInt().coerceAtMost(190)
      for (i in 0 until size) {
        val app = shown.getOrNull(i)
        views.setViewVisibility(APPS[i], if (app == null) View.INVISIBLE else View.VISIBLE)
        if (app == null) continue
        views.setImageViewBitmap(APP_ICONS[i], Apps.icon(context, app, pixels, true))
        views.setTextViewText(APP_NAMES[i], Apps.label(context, app))
        views.setOnClickPendingIntent(APPS[i], PendingIntent.getActivity(context, 0, OpenActivity.intent(context, app.component), FLAGS))
      }
      views.setViewVisibility(R.id.more, if (pages > 1) View.VISIBLE else View.GONE)
      views.setTextViewText(R.id.page, "${page + 1}/$pages")
      views.setOnClickPendingIntent(R.id.more, turnTo(context, tab, (page + 1) % pages))
      return views
    }

    private fun line(views: RemoteViews, id: Int, text: String?) {
      views.setTextViewText(id, text ?: "")
      views.setViewVisibility(id, if (text.isNullOrEmpty()) View.GONE else View.VISIBLE)
    }

    // The address makes each intent different; extras alone do not
    private fun turnTo(context: Context, tab: String, page: Int): PendingIntent =
      PendingIntent.getBroadcast(
        context, 0,
        Intent(context, AppsWidget::class.java).setAction(ACTION_SHOW).setData(Uri.parse("yawmi-tab://$tab/$page")).putExtra("tab", tab).putExtra("page", page),
        FLAGS
      )

    private fun link(context: Context, url: String): PendingIntent =
      PendingIntent.getActivity(context, 0, Intent(Intent.ACTION_VIEW, Uri.parse(url)).setPackage(context.packageName).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), FLAGS)
  }
}
