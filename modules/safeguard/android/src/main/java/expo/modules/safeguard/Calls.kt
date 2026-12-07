package expo.modules.safeguard

import android.Manifest
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.telecom.TelecomManager
import android.telephony.PhoneStateListener
import android.telephony.TelephonyManager

/**
 * Calls for the child, limited to the contacts the parent allowed.
 * Emergency numbers always pass. Numbers the parent did not allow are declined when they ring,
 * but only while SafeGuard is running (it is the home app, so it is).
 */
object Calls {
  private var listener: PhoneStateListener? = null
  private var tm: TelephonyManager? = null

  // Always allowed, in Egypt and elsewhere.
  private val EMERGENCY = setOf("112", "911", "999", "122", "123", "180", "128", "102", "105")

  fun normalize(n: String): String {
    val d = n.filter { it.isDigit() }
    return if (d.length > 9) d.takeLast(9) else d
  }

  fun isEmergency(n: String): Boolean = EMERGENCY.contains(n.filter { it.isDigit() })

  /** [{name, number}] the parent allowed. */
  fun contacts(ctx: Context): List<Pair<String, String>> = try {
    val arr = org.json.JSONArray(Store.contactsJson(ctx))
    val out = ArrayList<Pair<String, String>>()
    for (i in 0 until arr.length()) {
      val o = arr.optJSONObject(i) ?: continue
      val num = o.optString("number", "").trim()
      if (num.isNotEmpty()) out.add(Pair(o.optString("name", num), num))
    }
    out
  } catch (e: Throwable) { emptyList() }

  fun setContacts(ctx: Context, json: String): Boolean = try {
    org.json.JSONArray(json)
    Store.setContactsJson(ctx, json)
    true
  } catch (e: Throwable) { false }

  fun isAllowed(ctx: Context, number: String): Boolean {
    val n = number.trim()
    if (n.isEmpty()) return false
    if (isEmergency(n)) return true
    val t = normalize(n)
    if (t.isEmpty()) return false
    return contacts(ctx).any { normalize(it.second) == t }
  }

  /** Places the call only if the number is allowed or an emergency number. */
  fun call(ctx: Context, number: String): Boolean {
    val n = number.trim()
    if (!isAllowed(ctx, n)) return false
    return try {
      val i = Intent(Intent.ACTION_CALL, Uri.parse("tel:" + Uri.encode(n))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      ctx.startActivity(i)
      true
    } catch (e: Throwable) { false }
  }

  fun hasCallPerm(ctx: Context): Boolean = try {
    ctx.checkSelfPermission(Manifest.permission.CALL_PHONE) == PackageManager.PERMISSION_GRANTED
  } catch (e: Throwable) { false }

  /** A device owner can grant these silently, so the child never sees a permission prompt. */
  fun grantPerms(ctx: Context): Int {
    if (!DeviceOwner.isOwner(ctx)) return 0
    return try {
      val d = ctx.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
      val admin = ComponentName(ctx, SafeGuardAdmin::class.java)
      var n = 0
      for (p in listOf(Manifest.permission.CALL_PHONE, Manifest.permission.READ_PHONE_STATE, Manifest.permission.ANSWER_PHONE_CALLS)) {
        try { if (d.setPermissionGrantState(admin, ctx.packageName, p, DevicePolicyManager.PERMISSION_GRANT_STATE_GRANTED)) n++ } catch (e: Throwable) { }
      }
      n
    } catch (e: Throwable) { 0 }
  }

  @Suppress("DEPRECATION")
  fun startGuard(ctx: Context) {
    if (listener != null) return
    try {
      tm = ctx.getSystemService(Context.TELEPHONY_SERVICE) as TelephonyManager
      val l = object : PhoneStateListener() {
        override fun onCallStateChanged(state: Int, number: String?) {
          try {
            if (state != TelephonyManager.CALL_STATE_RINGING) return
            val n = number ?: return
            if (n.isEmpty() || isAllowed(ctx, n)) return
            if (Build.VERSION.SDK_INT < 28) return
            val tcm = ctx.getSystemService(Context.TELECOM_SERVICE) as TelecomManager
            if (tcm.endCall()) Store.addDeclined(ctx, n)
          } catch (e: Throwable) { }
        }
      }
      listener = l
      tm?.listen(l, PhoneStateListener.LISTEN_CALL_STATE)
      Store.setCallGuard(ctx, true)
    } catch (e: Throwable) { }
  }

  fun stopGuard() {
    try { listener?.let { tm?.listen(it, PhoneStateListener.LISTEN_NONE) } } catch (e: Throwable) { }
    listener = null
  }

  /** Who handles calls right now, and whether the app holds the permissions it needs. */
  fun info(ctx: Context): String {
    val o = org.json.JSONObject()
    try {
      o.put("callPerm", hasCallPerm(ctx))
      o.put("emergency", org.json.JSONArray(EMERGENCY.sorted()))
      o.put("contacts", org.json.JSONArray(Store.contactsJson(ctx)))
      o.put("declined", org.json.JSONArray(Store.declinedJson(ctx)))
      if (Build.VERSION.SDK_INT >= 29) {
        val tcm = ctx.getSystemService(Context.TELECOM_SERVICE) as TelecomManager
        o.put("dialer", tcm.defaultDialerPackage ?: "")
      }
    } catch (e: Throwable) { }
    return o.toString()
  }
}
