package expo.modules.safeguard

import android.content.Context
import java.security.MessageDigest
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** Settings and counters shared by the JS module and the accessibility service. */
object Store {
  private fun sha(s: String): String =
    MessageDigest.getInstance("SHA-256").digest(("safeguard-salt:" + s).toByteArray()).joinToString("") { "%02x".format(it) }

  fun hasPin(ctx: Context): Boolean = !(p(ctx).getString("pinHash", "") ?: "").isEmpty()
  fun setPin(ctx: Context, pin: String) = p(ctx).edit().putString("pinHash", sha(pin)).apply()
  fun checkPin(ctx: Context, pin: String): Boolean = (p(ctx).getString("pinHash", "") ?: "") == sha(pin)

  private const val PREFS = "safeguard"

  private fun p(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
  private fun today(): String = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

  fun limitMinutes(ctx: Context): Int = p(ctx).getInt("limitMin", 60)
  fun setLimitMinutes(ctx: Context, v: Int) = p(ctx).edit().putInt("limitMin", v).apply()

  fun extraKeywords(ctx: Context): Set<String> = p(ctx).getStringSet("extraKeywords", emptySet()) ?: emptySet()
  fun setExtraKeywords(ctx: Context, v: List<String>) = p(ctx).edit().putStringSet("extraKeywords", v.toSet()).apply()

  fun blockedCount(ctx: Context): Int = p(ctx).getInt("blockedCount", 0)
  fun incBlocked(ctx: Context) = p(ctx).edit().putInt("blockedCount", blockedCount(ctx) + 1).apply()

  fun usedSeconds(ctx: Context): Int {
    val pr = p(ctx)
    if (pr.getString("day", "") != today()) {
      pr.edit().putString("day", today()).putInt("usedSec", 0).putInt("bonusMin", 0).remove("appUsed").apply()
      return 0
    }
    return pr.getInt("usedSec", 0)
  }
  fun addUsed(ctx: Context, sec: Int) {
    val cur = usedSeconds(ctx)
    p(ctx).edit().putInt("usedSec", cur + sec).apply()
  }
  fun resetUsed(ctx: Context) = p(ctx).edit().putString("day", today()).putInt("usedSec", 0).putInt("bonusMin", 0).remove("appUsed").apply()

  fun bonusMinutes(ctx: Context): Int { usedSeconds(ctx); return p(ctx).getInt("bonusMin", 0) }
  fun addBonus(ctx: Context, m: Int) { val b = bonusMinutes(ctx); p(ctx).edit().putInt("bonusMin", b + m).apply() }

  /** Allowed seconds today, including PIN-granted extra time. */
  fun allowedSeconds(ctx: Context): Int = (limitMinutes(ctx) + bonusMinutes(ctx)) * 60

  // ---- bedtime (minutes since midnight)
  fun setBedtime(ctx: Context, on: Boolean, start: Int, end: Int) = p(ctx).edit().putBoolean("bedOn", on).putInt("bedStart", start).putInt("bedEnd", end).apply()
  fun addBedPass(ctx: Context, minutes: Int) = p(ctx).edit().putLong("bedPassUntil", System.currentTimeMillis() + minutes * 60000L).apply()
  fun inBedtime(ctx: Context): Boolean {
    val pr = p(ctx)
    if (!pr.getBoolean("bedOn", false)) return false
    if (System.currentTimeMillis() < pr.getLong("bedPassUntil", 0L)) return false
    val c = java.util.Calendar.getInstance()
    val m = c.get(java.util.Calendar.HOUR_OF_DAY) * 60 + c.get(java.util.Calendar.MINUTE)
    val st = pr.getInt("bedStart", 21 * 60)
    val en = pr.getInt("bedEnd", 7 * 60)
    return if (st <= en) (m >= st && m < en) else (m >= st || m < en)
  }
  /** "" = free, "limit" = daily limit reached, "bedtime" = inside bedtime. */
  fun lockReason(ctx: Context): String {
    if (limitMinutes(ctx) > 0 && usedSeconds(ctx) >= allowedSeconds(ctx)) return "limit"
    if (inBedtime(ctx)) return "bedtime"
    return ""
  }

  // ---- per-app limits and usage (JSON maps package -> minutes / seconds)
  private fun readMap(ctx: Context, key: String): org.json.JSONObject =
    try { org.json.JSONObject(p(ctx).getString(key, "{}") ?: "{}") } catch (e: Exception) { org.json.JSONObject() }
  fun setAppLimits(ctx: Context, json: String) = p(ctx).edit().putString("appLimits", json).apply()
  fun appLimitMinutes(ctx: Context, pkg: String): Int = readMap(ctx, "appLimits").optInt(pkg, 0)
  fun appUsedSeconds(ctx: Context, pkg: String): Int { usedSeconds(ctx); return readMap(ctx, "appUsed").optInt(pkg, 0) }
  fun appUsedJson(ctx: Context): String { usedSeconds(ctx); return p(ctx).getString("appUsed", "{}") ?: "{}" }
  fun addAppUsed(ctx: Context, pkg: String, sec: Int) {
    usedSeconds(ctx)
    val o = readMap(ctx, "appUsed")
    o.put(pkg, o.optInt(pkg, 0) + sec)
    p(ctx).edit().putString("appUsed", o.toString()).apply()
  }

  // ---- sites the parent allows even if a blocked word shows up
  fun allowedWords(ctx: Context): Set<String> = p(ctx).getStringSet("allowedWords", emptySet()) ?: emptySet()
  fun setAllowedWords(ctx: Context, v: List<String>) = p(ctx).edit().putStringSet("allowedWords", v.toSet()).apply()

  fun setPinHash(ctx: Context, h: String) = p(ctx).edit().putString("pinHash", h).apply()

  // ---- device owner state: the child home, the apps to block, the apps we hid ----
  fun childHome(ctx: Context): Boolean = p(ctx).getBoolean("childHome", false)
  fun setChildHome(ctx: Context, v: Boolean) = p(ctx).edit().putBoolean("childHome", v).apply()
  fun blockedPkgs(ctx: Context): Set<String> = p(ctx).getStringSet("blockedPkgs", emptySet()) ?: emptySet()
  fun setBlockedPkgs(ctx: Context, v: List<String>) = p(ctx).edit().putStringSet("blockedPkgs", v.toSet()).apply()
  fun hiddenPkgs(ctx: Context): Set<String> = p(ctx).getStringSet("hiddenPkgs", emptySet()) ?: emptySet()
  fun setHiddenPkgs(ctx: Context, v: List<String>) = p(ctx).edit().putStringSet("hiddenPkgs", v.toSet()).apply()

  // ---- store: apps the parent approved, and the short install window ----
  fun approvedJson(ctx: Context): String = p(ctx).getString("approved", "[]") ?: "[]"
  fun setApprovedJson(ctx: Context, v: String) = p(ctx).edit().putString("approved", v).apply()
  fun windowUntil(ctx: Context): Long = p(ctx).getLong("windowUntil", 0L)
  fun setWindowUntil(ctx: Context, v: Long) = p(ctx).edit().putLong("windowUntil", v).apply()
  fun installBefore(ctx: Context): Set<String> = p(ctx).getStringSet("installBefore", emptySet()) ?: emptySet()
  fun setInstallBefore(ctx: Context, v: Set<String>) = p(ctx).edit().putStringSet("installBefore", v).apply()
  fun lastBlockedJson(ctx: Context): String = p(ctx).getString("lastBlocked", "[]") ?: "[]"
  fun setLastBlockedJson(ctx: Context, v: String) = p(ctx).edit().putString("lastBlocked", v).apply()
  fun accountsLocked(ctx: Context): Boolean = p(ctx).getBoolean("accountsLocked", false)
  fun setAccountsLocked(ctx: Context, v: Boolean) = p(ctx).edit().putBoolean("accountsLocked", v).apply()

  // ---- notifications mirrored for SafeGuard's own shade ----
  fun notifJson(ctx: Context): String = p(ctx).getString("notifJson", "[]") ?: "[]"
  fun setNotifJson(ctx: Context, v: String) = p(ctx).edit().putString("notifJson", v).apply()
  fun notifMuted(ctx: Context): Set<String> = p(ctx).getStringSet("notifMuted", emptySet()) ?: emptySet()
  fun setNotifMuted(ctx: Context, v: List<String>) = p(ctx).edit().putStringSet("notifMuted", v.toSet()).apply()

  // ---- calls: the allowed contacts and the numbers SafeGuard declined ----
  fun contactsJson(ctx: Context): String = p(ctx).getString("contacts", "[]") ?: "[]"
  fun setContactsJson(ctx: Context, v: String) = p(ctx).edit().putString("contacts", v).apply()
  fun declinedJson(ctx: Context): String = p(ctx).getString("declined", "[]") ?: "[]"
  fun addDeclined(ctx: Context, n: String) {
    try {
      val arr = org.json.JSONArray(declinedJson(ctx))
      arr.put(org.json.JSONObject().put("number", n).put("at", System.currentTimeMillis()))
      val keep = org.json.JSONArray()
      val from = if (arr.length() > 50) arr.length() - 50 else 0
      for (i in from until arr.length()) keep.put(arr.get(i))
      p(ctx).edit().putString("declined", keep.toString()).apply()
    } catch (e: Throwable) { }
  }

  // ---- child shell: wallpaper and the tiles the parent allows ----
  fun wallpaper(ctx: Context): String = p(ctx).getString("wall", "stars") ?: "stars"
  fun setWallpaper(ctx: Context, v: String) = p(ctx).edit().putString("wall", v).apply()
  fun wallAllowed(ctx: Context): Boolean = p(ctx).getBoolean("wallAllowed", true)
  fun setWallAllowed(ctx: Context, v: Boolean) = p(ctx).edit().putBoolean("wallAllowed", v).apply()
  fun hiddenTiles(ctx: Context): Set<String> = p(ctx).getStringSet("hiddenTiles", emptySet()) ?: emptySet()
  fun setHiddenTiles(ctx: Context, v: List<String>) = p(ctx).edit().putStringSet("hiddenTiles", v.toSet()).apply()

  fun callGuard(ctx: Context): Boolean = p(ctx).getBoolean("callGuard", false)
  fun setCallGuard(ctx: Context, v: Boolean) = p(ctx).edit().putBoolean("callGuard", v).apply()
}
