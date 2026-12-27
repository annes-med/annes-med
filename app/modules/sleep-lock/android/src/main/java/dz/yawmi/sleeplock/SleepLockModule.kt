package dz.yawmi.sleeplock

import android.content.Context
import android.os.PowerManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Keeps the processor (not the screen) awake while sleep sounds play. */
class SleepLockModule : Module() {
  private var lock: PowerManager.WakeLock? = null

  private fun release() {
    lock?.let { if (it.isHeld) it.release() }
    lock = null
  }

  override fun definition() = ModuleDefinition {
    Name("SleepLock")

    // The timeout is a safety net: the phone frees the lock even if release() is never called
    Function("acquire") { timeoutMs: Double ->
      release()
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
      lock = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "yawmi:sleep-sounds").apply {
        setReferenceCounted(false)
        acquire(timeoutMs.toLong())
      }
    }

    Function("release") { release() }

    OnDestroy { release() }
  }
}
