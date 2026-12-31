package dz.yawmi.homewidget

import android.animation.ValueAnimator
import android.app.Activity
import android.app.ActivityOptions
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.CountDownTimer
import android.view.Gravity
import android.view.View
import android.view.animation.AccelerateDecelerateInterpolator
import android.view.animation.DecelerateInterpolator
import android.view.animation.OvershootInterpolator
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast

/** Opens an app chosen on the widget. Apps that eat time ask for one breath of five seconds first. */
class OpenActivity : Activity() {
  private var timer: CountDownTimer? = null
  private var tile: View? = null

  override fun onCreate(saved: Bundle?) {
    super.onCreate(saved)
    start(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    start(intent)
  }

  private fun start(intent: Intent) {
    stopMoving()
    val component = intent.getStringExtra("component")?.let { ComponentName.unflattenFromString(it) } ?: return finish()
    val app = Apps.all(this).firstOrNull { it.component == component }
    when {
      app == null -> open(component)
      app.locked -> breathe(app)
      else -> fly(app)
    }
  }

  /** The app's icon turns to face you on a tile of glass, and the app grows out of it. */
  private fun fly(app: App) {
    if (Build.VERSION.SDK_INT >= 26 && !ValueAnimator.areAnimatorsEnabled()) return open(app.component)
    val dp = resources.displayMetrics.density
    val side = (148 * dp).toInt()
    val glass = FrameLayout(this).apply {
      background = GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(0xB3FFFFFF.toInt(), 0x59E2C7B6, 0x8CC98A6B.toInt())).apply {
        cornerRadius = 46 * dp
        setStroke((1.5f * dp).toInt(), 0xCCFFFFFF.toInt())
      }
      val icon = (92 * dp).toInt()
      addView(ImageView(this@OpenActivity).apply { setImageBitmap(Apps.icon(this@OpenActivity, app, icon, false)) }, FrameLayout.LayoutParams(icon, icon, Gravity.CENTER))
      cameraDistance = 1400 * dp
      rotationY = -78f
      rotationX = 14f
      scaleX = 0.45f
      scaleY = 0.45f
      alpha = 0f
    }
    clear()
    setContentView(FrameLayout(this).apply { addView(glass, FrameLayout.LayoutParams(side, side, Gravity.CENTER)) })
    tile = glass
    glass.animate().alpha(1f).rotationY(0f).rotationX(0f).scaleX(1f).scaleY(1f).setDuration(300).setInterpolator(OvershootInterpolator(1.1f)).withEndAction {
      open(app.component, glass)
    }.start()
  }

  private fun clear() = window.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))

  private fun stopMoving() {
    timer?.cancel()
    // A cancelled movement does not go on to open its app
    tile?.animate()?.cancel()
    tile = null
  }

  private fun open(component: ComponentName, from: View? = null) {
    try {
      startActivity(
        Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setComponent(component)
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED),
        from?.let { ActivityOptions.makeScaleUpAnimation(it, 0, 0, it.width, it.height).toBundle() }
      )
      Apps.countOpening(this, component.packageName)
    } catch (e: Exception) {
      Toast.makeText(this, "هذا التطبيق ما بقاش في الهاتف", Toast.LENGTH_SHORT).show()
    }
    AppsWidget.refresh(this)
    from?.animate()?.scaleX(1.5f)?.scaleY(1.5f)?.alpha(0f)?.setDuration(160)?.setInterpolator(DecelerateInterpolator())?.start()
    finish()
  }

  private fun breathe(app: App) {
    val dp = resources.displayMetrics.density
    val medium = font(R.font.yawmi_medium)
    val light = font(R.font.yawmi_light)
    fun text(value: String, size: Float, face: Typeface, tint: Int = Color.WHITE) = TextView(this).apply {
      text = value
      textSize = size
      typeface = face
      gravity = Gravity.CENTER
      setTextColor(tint)
    }
    fun glass(from: String, to: String, radius: Float) = GradientDrawable(GradientDrawable.Orientation.TL_BR, intArrayOf(Color.parseColor(from), Color.parseColor(to))).apply {
      cornerRadius = radius * dp
      setStroke((1.5f * dp).toInt(), 0x40FFFFFF)
    }

    val circle = text("5", 60f, light).apply { background = glass("#A47864", "#5A443A", 100f) }
    val stay = text("بطلت، نرجع", 17f, medium).apply {
      background = glass("#A8431F", "#C0502A", 28f)
      isClickable = true
      setOnClickListener { finish() }
    }
    val enter = text("ادخل", 16f, medium, Color.WHITE).apply {
      alpha = 0.4f
      isEnabled = false
      setOnClickListener { open(app.component) }
    }
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      layoutDirection = View.LAYOUT_DIRECTION_RTL
      setBackgroundColor(Color.parseColor("#F21D1511"))
      fun add(view: View, w: Int, h: Int, top: Int) = addView(view, LinearLayout.LayoutParams(if (w > 0) (w * dp).toInt() else w, if (h > 0) (h * dp).toInt() else h).apply { topMargin = (top * dp).toInt() })
      add(text("محتاج ${Apps.label(this@OpenActivity, app)} دركا؟", 20f, medium), -2, -2, 0)
      add(circle, 200, 200, 34)
      add(stay, 230, 56, 40)
      add(enter, 230, 56, 6)
    }
    clear()
    setContentView(root)

    circle.scaleX = 0.7f
    circle.scaleY = 0.7f
    val move = { to: Float, then: () -> Unit -> circle.animate().scaleX(to).scaleY(to).setDuration(2500).setInterpolator(AccelerateDecelerateInterpolator()).withEndAction(then).start() }
    move(1f) { move(0.7f) {} }
    timer = object : CountDownTimer(5000, 100) {
      override fun onTick(left: Long) {
        circle.text = "${(left + 999) / 1000}"
      }

      override fun onFinish() {
        circle.text = "✓"
        enter.isEnabled = true
        enter.alpha = 1f
      }
    }.start()
  }

  // Leaving the breath means the answer was no
  override fun onStop() {
    super.onStop()
    if (!isFinishing) finish()
  }

  override fun onDestroy() {
    stopMoving()
    super.onDestroy()
  }

  private fun font(id: Int): Typeface =
    if (Build.VERSION.SDK_INT >= 26) resources.getFont(id) else Typeface.DEFAULT

  companion object {
    fun intent(context: Context, component: ComponentName): Intent {
      val id = component.flattenToString()
      return Intent(context, OpenActivity::class.java)
        .setData(Uri.fromParts("yawmi-app", id, null))
        .putExtra("component", id)
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
  }
}
