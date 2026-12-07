package expo.modules.safeguard

import android.accessibilityservice.AccessibilityService
import android.content.Context
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Toast

class SafeGuardService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private var currentPkg: String = ""
  private var lastScan = 0L
  private var lastBlock = 0L
  private var lastAppBlock = 0L
  private var lastDialerBlock = 0L
  private val dialerPkgs = setOf(
    "com.android.dialer", "com.google.android.dialer", "com.samsung.android.dialer",
    "com.android.contacts", "com.google.android.contacts", "com.samsung.android.app.contacts"
  )

  private fun phoneBusy(): Boolean = try {
    val am = getSystemService(Context.AUDIO_SERVICE) as android.media.AudioManager
    am.mode == android.media.AudioManager.MODE_IN_CALL || am.mode == android.media.AudioManager.MODE_RINGTONE || am.mode == android.media.AudioManager.MODE_IN_COMMUNICATION
  } catch (e: Throwable) { false }
  private var launcherPkgs: Set<String> = emptySet()

  // Apps that stay usable at the limit: our own app (for the PIN), phone calls, system UI.
  private val alwaysAllowed = setOf(
    "com.android.systemui", "com.android.dialer", "com.google.android.dialer",
    "com.samsung.android.dialer", "com.android.phone", "com.android.emergency"
  )

  private val ticker = object : Runnable {
    override fun run() {
      try { tick() } catch (_: Throwable) {}
      handler.postDelayed(this, 1000)
    }
  }

  override fun onServiceConnected() {
    super.onServiceConnected()
    val home = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
    launcherPkgs = packageManager.queryIntentActivities(home, 0).map { it.activityInfo.packageName }.toSet()
    handler.removeCallbacks(ticker)
    handler.post(ticker)
  }

  override fun onDestroy() {
    handler.removeCallbacks(ticker)
    super.onDestroy()
  }

  override fun onInterrupt() {}

  private fun isAllowedPkg(pkg: String): Boolean =
    pkg.isEmpty() || pkg == packageName || pkg in alwaysAllowed || pkg in launcherPkgs

  /** Runs every second: counts screen time and enforces limit, bedtime and per-app limits. */
  private fun tick() {
    val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
    if (!pm.isInteractive) return
    if (isAllowedPkg(currentPkg)) return
    if (Store.lockReason(this).isEmpty()) {
      Store.addUsed(this, 1)
      Store.addAppUsed(this, currentPkg, 1)
    }
    val now = System.currentTimeMillis()
    val reason = Store.lockReason(this)
    if (reason.isNotEmpty()) {
      // Bring SafeGuard to the front: it shows the PIN lock screen. SafeGuard itself is not counted.
      if (now - lastBlock > 3000) {
        lastBlock = now
        val launch = packageManager.getLaunchIntentForPackage(packageName)
        if (launch != null) {
          launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
          startActivity(launch)
        } else {
          performGlobalAction(GLOBAL_ACTION_HOME)
        }
        val msg = if (reason == "bedtime") "Bedtime. Ask a parent for the PIN." else "Screen time is over. Ask a parent for the PIN."
        Toast.makeText(this, msg, Toast.LENGTH_LONG).show()
      }
      return
    }
    val lim = Store.appLimitMinutes(this, currentPkg)
    if (lim > 0 && Store.appUsedSeconds(this, currentPkg) >= lim * 60 && now - lastAppBlock > 2000) {
      lastAppBlock = now
      performGlobalAction(GLOBAL_ACTION_HOME)
      Toast.makeText(this, "Time for this app is over today.", Toast.LENGTH_LONG).show()
    }
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event == null) return
    val pkg = event.packageName?.toString() ?: return
    if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
      // Ignore transient system panels (keyboard, notification shade) when tracking the foreground app.
      if (pkg != "com.android.systemui" && !pkg.contains("inputmethod")) currentPkg = pkg
    }
    if (pkg == packageName || pkg == "com.android.systemui" || pkg in launcherPkgs) return

    // The phone app stays installed so calls can ring, but the child may not open it to dial.
    // During a ringing or running call it is left alone.
    if (dialerPkgs.contains(pkg)) {
      if (!phoneBusy()) {
        val now2 = System.currentTimeMillis()
        if (now2 - lastDialerBlock > 3000) {
          lastDialerBlock = now2
          performGlobalAction(GLOBAL_ACTION_HOME)
          Toast.makeText(this, "Use the Phone app in SafeGuard.", Toast.LENGTH_SHORT).show()
        }
      }
      return
    }

    // Limit reached: the ticker sends the user home; nothing to scan.
    val now = System.currentTimeMillis()
    if (now - lastScan < 800) return
    lastScan = now

    val root = rootInActiveWindow ?: return
    val extra = Store.extraKeywords(this)
    val sb = StringBuilder()
    collectText(root, sb, intArrayOf(0))
    val txt = sb.toString()
    val low = txt.lowercase(java.util.Locale.ROOT)
    if (Store.allowedWords(this).any { it.isNotBlank() && low.contains(it.lowercase(java.util.Locale.ROOT)) }) return
    if (Detector.isHarmful(txt, extra)) {
      if (now - lastBlock > 3000) {
        lastBlock = now
        Store.incBlocked(this)
        Toast.makeText(this, "Blocked by SafeGuard", Toast.LENGTH_SHORT).show()
      }
      performGlobalAction(GLOBAL_ACTION_HOME)
    }
  }

  private fun collectText(node: AccessibilityNodeInfo?, sb: StringBuilder, count: IntArray) {
    if (node == null || count[0] > 600) return
    count[0]++
    node.text?.let { sb.append(it).append(' ') }
    node.contentDescription?.let { sb.append(it).append(' ') }
    for (i in 0 until node.childCount) {
      collectText(node.getChild(i), sb, count)
    }
  }
}
