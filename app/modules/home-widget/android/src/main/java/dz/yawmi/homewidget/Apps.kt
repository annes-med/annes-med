package dz.yawmi.homewidget

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.ResolveInfo
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.drawable.AdaptiveIconDrawable
import android.os.Build
import java.util.Calendar

/** An app on the phone. `id` is its package and activity. */
class App(val info: ResolveInfo, val group: String, val locked: Boolean) {
  val pkg: String = info.activityInfo.packageName
  val component = ComponentName(pkg, info.activityInfo.name)
  val id: String = component.flattenToString()
}

/** Which apps there are, where each one belongs, and which are opened at what time of day. */
object Apps {
  val GROUPS = listOf("now", "talk", "work", "fun", "tool")
  private const val STORE = "yawmi-apps"

  // Parts of package names, in the order the apps should appear in until there is something to learn from
  private val KNOWN = listOf(
    "talk" to listOf("com.whatsapp", "dialer", "com.samsung.android.dialer", "com.android.contacts", "facebook.orca", "facebook.mlite", "telegram", "viber", "imo.", "com.google.android.gm", "messaging", ".mms", "contacts", "truecaller", "signal", "snapchat", "discord", "tachyon", "zoom", "skype"),
    "fun" to listOf("facebook.katana", "facebook.lite", "instagram", "musically", "tiktok", "trill", "youtube", "gallery", "photos", "camera", "spotify", "anghami", "netflix", "twitter", "pinterest", "vlc", "music", "video", "game"),
    "work" to listOf("anthropic", "chatgpt", "openai", "facebook.adsmanager", "facebook.pages", "business", "shopify", "ecotrack", "docs", "sheets", "drive", "office", "excel", "word", "canva", "capcut", "lemon.lvoverseas", "github", "notion", "chrome", "calendar", "files", "myfiles", "documentsui", "elevenlabs", "linkedin", "slack"),
    "tool" to listOf("deskclock", "clock", "calculator", "settings", "maps", "weather", "baridimob", "poste", "djezzy", "mobilis", "ooredoo", "vending", "flashlight", "compass", "recorder"),
  )
  private val LOCKED = listOf("facebook.katana", "facebook.lite", "instagram", "musically", "trill", "com.google.android.youtube")

  /** What fits each part of the day before anything is learnt. */
  private val START = listOf(
    listOf("clock", "dialer", "weather", "com.whatsapp", "com.google.android.gm", "calendar", "chrome", "maps"),
    listOf("anthropic", "com.whatsapp", "dialer", "adsmanager", "sheets", "chrome", "drive", "com.google.android.gm"),
    listOf("com.whatsapp", "dialer", "youtube", "camera", "gallery", "photos", "maps", "chrome"),
    listOf("clock", "com.whatsapp", "spotify", "anthropic", "gallery", "photos", "settings", "chrome"),
  )

  private fun store(context: Context) = context.getSharedPreferences(STORE, Context.MODE_PRIVATE)

  private fun defaultGroup(info: ResolveInfo): String {
    val pkg = info.activityInfo.packageName.lowercase()
    KNOWN.firstOrNull { (_, parts) -> parts.any { it in pkg } }?.let { return it.first }
    return when (if (Build.VERSION.SDK_INT >= 26) info.activityInfo.applicationInfo.category else -1) {
      ApplicationInfo.CATEGORY_GAME, ApplicationInfo.CATEGORY_AUDIO, ApplicationInfo.CATEGORY_VIDEO, ApplicationInfo.CATEGORY_IMAGE, ApplicationInfo.CATEGORY_NEWS -> "fun"
      ApplicationInfo.CATEGORY_SOCIAL -> "talk"
      ApplicationInfo.CATEGORY_PRODUCTIVITY -> "work"
      else -> "tool"
    }
  }

  fun all(context: Context): List<App> {
    val s = store(context)
    return context.packageManager.queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)
      .filter { it.activityInfo.packageName != context.packageName }
      .distinctBy { it.activityInfo.packageName + "/" + it.activityInfo.name }
      .map {
        val pkg = it.activityInfo.packageName
        App(it, s.getString("group:$pkg", null) ?: defaultGroup(it), s.getBoolean("lock:$pkg", LOCKED.any { part -> part in pkg }))
      }
  }

  fun label(context: Context, app: App) = app.info.loadLabel(context.packageManager).toString()

  /** Night, morning, work hours, evening. */
  fun part(hour: Int = Calendar.getInstance().get(Calendar.HOUR_OF_DAY)) = if (hour < 5 || hour >= 21) 3 else if (hour < 9) 0 else if (hour < 17) 1 else 2

  /** The apps of one tab, the most opened first. */
  fun of(context: Context, tab: String): List<App> {
    val s = store(context)
    val part = part()
    val opened = { app: App, p: Int -> s.getInt("open:$p:${app.pkg}", 0) }
    if (tab == "now") {
      val first = START[part]
      return all(context).map { app ->
        val place = first.indexOfFirst { it in app.pkg }
        // Every opening at this time of day counts; the starting list fades as habits show
        app to opened(app, part) * 3 + (0..3).sumOf { opened(app, it) } + (if (place < 0) 0 else first.size - place)
      }.filter { it.second > 0 }.sortedByDescending { it.second }.map { it.first }.distinctBy { it.pkg }.take(MAX_NOW)
    }
    val order = KNOWN.firstOrNull { it.first == tab }?.second ?: emptyList()
    return all(context).filter { it.group == tab }
      .map { Triple(it, (0..3).sumOf { p -> opened(it, p) }, order.indexOfFirst { part -> part in it.pkg }.let { i -> if (i < 0) 999 else i }) }
      .sortedWith(compareByDescending<Triple<App, Int, Int>> { it.second }.thenBy { it.third }.thenBy { label(context, it.first) })
      .map { it.first }
  }
  private const val MAX_NOW = 12

  fun setGroup(context: Context, pkg: String, group: String) = store(context).edit().putString("group:$pkg", group).apply()
  fun setLocked(context: Context, pkg: String, on: Boolean) = store(context).edit().putBoolean("lock:$pkg", on).apply()

  fun countOpening(context: Context, pkg: String) {
    val key = "open:${part()}:$pkg"
    val s = store(context)
    s.edit().putInt(key, s.getInt(key, 0) + 1).apply()
  }

  /** The app's own icon as a piece of rounded glass, with a small lock when it asks for a breath first. */
  fun icon(context: Context, app: App, size: Int, badge: Boolean): Bitmap {
    val out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val c = Canvas(out)
    val line = size * 0.028f
    val box = RectF(line, line, size - line, size - line)
    val radius = size * 0.34f
    val shape = Path().apply { addRoundRect(box, radius, radius, Path.Direction.CW) }
    val drawable = try { app.info.loadIcon(context.packageManager) } catch (e: Exception) { context.packageManager.defaultActivityIcon }

    c.save()
    c.clipPath(shape)
    if (Build.VERSION.SDK_INT >= 26 && drawable is AdaptiveIconDrawable) {
      // The layers of these icons reach a quarter further than what is meant to be seen
      val extra = (size * 0.25f).toInt()
      for (layer in listOf(drawable.background, drawable.foreground)) {
        layer?.setBounds(-extra, -extra, size + extra, size + extra)
        layer?.draw(c)
      }
    } else {
      c.drawColor(0x40FFFFFF)
      val gap = (size * 0.14f).toInt()
      drawable.setBounds(gap, gap, size - gap, size - gap)
      drawable.draw(c)
    }
    // Light falling on the glass from above
    c.drawRect(box, Paint().apply { shader = LinearGradient(0f, 0f, size * 0.3f, size * 0.62f, 0x47FFFFFF, 0x00FFFFFF, Shader.TileMode.CLAMP) })
    c.restore()

    val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      strokeWidth = line
      shader = LinearGradient(0f, 0f, 0f, size.toFloat(), 0xA6FFFFFF.toInt(), 0x33FFFFFF, Shader.TileMode.CLAMP)
    }
    c.drawRoundRect(box, radius, radius, edge)

    if (badge && app.locked) {
      val r = size * 0.18f
      val x = r + line
      val y = size - r - line
      c.drawCircle(x, y, r, Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.parseColor("#1D1748") })
      context.getDrawable(R.drawable.yawmi_ic_lock)!!.mutate().apply {
        setTint(Color.parseColor("#FFC256"))
        val h = r * 0.62f
        setBounds((x - h).toInt(), (y - h).toInt(), (x + h).toInt(), (y + h).toInt())
        draw(c)
      }
    }
    return out
  }
}
