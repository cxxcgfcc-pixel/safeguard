package expo.modules.safeguard

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/**
 * Mirrors the phone's notifications so SafeGuard can draw its own shade inside the child shell.
 * Needs notification access, which the parent grants once in Android settings (or with adb).
 * Everything stays on the device; muted apps are dropped before anything is stored.
 */
class SafeGuardNotifications : NotificationListenerService() {
  override fun onListenerConnected() { super.onListenerConnected(); snapshot() }
  override fun onNotificationPosted(sbn: StatusBarNotification?) { snapshot() }
  override fun onNotificationRemoved(sbn: StatusBarNotification?) { snapshot() }

  private fun snapshot() {
    try {
      val arr = org.json.JSONArray()
      val list = activeNotifications
      if (list == null) { Store.setNotifJson(this, arr.toString()); return }
      val muted = Store.notifMuted(this)
      val pm = packageManager
      for (n in list) {
        val pkg = n.packageName ?: continue
        if (pkg == packageName || muted.contains(pkg)) continue
        val ex = n.notification?.extras ?: continue
        val title = ex.getCharSequence(Notification.EXTRA_TITLE)?.toString() ?: ""
        val text = (ex.getCharSequence(Notification.EXTRA_TEXT) ?: ex.getCharSequence(Notification.EXTRA_BIG_TEXT))?.toString() ?: ""
        if (title.isBlank() && text.isBlank()) continue
        val o = org.json.JSONObject()
        o.put("pkg", pkg)
        o.put("app", try { pm.getApplicationLabel(pm.getApplicationInfo(pkg, 0)).toString() } catch (e: Throwable) { pkg })
        o.put("title", title.take(120))
        o.put("text", text.take(220))
        o.put("at", n.postTime)
        arr.put(o)
      }
      Store.setNotifJson(this, arr.toString())
    } catch (e: Throwable) { }
  }
}
