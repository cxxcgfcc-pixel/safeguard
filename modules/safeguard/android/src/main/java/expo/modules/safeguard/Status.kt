package expo.modules.safeguard

import android.content.Context
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.BatteryManager
import android.os.Build

/** Battery and connection, for the status strip SafeGuard draws instead of the hidden system one. */
object Status {
  fun info(ctx: Context): String {
    val o = org.json.JSONObject()
    try {
      val bm = ctx.getSystemService(Context.BATTERY_SERVICE) as BatteryManager
      val lvl = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY)
      o.put("battery", if (lvl in 0..100) lvl else -1)
      o.put("charging", if (Build.VERSION.SDK_INT >= 23) bm.isCharging else false)
    } catch (e: Throwable) { }
    try {
      val cm = ctx.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
      val n = cm.activeNetwork
      val caps = if (n != null) cm.getNetworkCapabilities(n) else null
      o.put("net", when {
        caps == null -> "off"
        caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "wifi"
        caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "mobile"
        else -> "other"
      })
    } catch (e: Throwable) { o.put("net", "off") }
    o.put("at", System.currentTimeMillis())
    return o.toString()
  }
}
