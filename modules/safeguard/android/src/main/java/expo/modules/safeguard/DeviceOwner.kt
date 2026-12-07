package expo.modules.safeguard

import android.app.Activity
import android.app.ActivityManager
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.Build
import android.view.View
import android.view.WindowManager

/**
 * Everything that only works when SafeGuard is the phone's device owner.
 * The phone is provisioned once with adb (see SETUP-DEVICE-OWNER.md); after that the app can be
 * the home screen, keep the child inside itself, hide apps and stop the uninstall.
 * Every call is guarded: without device owner it reports false and changes nothing.
 */
object DeviceOwner {
  private fun admin(ctx: Context): ComponentName = ComponentName(ctx, SafeGuardAdmin::class.java)
  private fun dpm(ctx: Context): DevicePolicyManager =
    ctx.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager

  fun isOwner(ctx: Context): Boolean = try { dpm(ctx).isDeviceOwnerApp(ctx.packageName) } catch (e: Throwable) { false }
  fun isAdmin(ctx: Context): Boolean = try { dpm(ctx).isAdminActive(admin(ctx)) } catch (e: Throwable) { false }

  /** The activity Android would open for this app: MainActivity. */
  private fun selfComponent(ctx: Context): ComponentName? =
    try { ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.component } catch (e: Throwable) { null }

  /** True when SafeGuard is the app Android treats as home right now. */
  fun isHome(ctx: Context): Boolean = try {
    val i = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
    val ri = ctx.packageManager.resolveActivity(i, PackageManager.MATCH_DEFAULT_ONLY)
    ri?.activityInfo?.packageName == ctx.packageName
  } catch (e: Throwable) { false }

  /** Makes SafeGuard the home app (device owner can do it without the user choosing) or gives it back. */
  fun setHome(ctx: Context, on: Boolean): Boolean {
    if (!isOwner(ctx)) return false
    return try {
      val d = dpm(ctx)
      if (on) {
        val c = selfComponent(ctx) ?: return false
        val f = IntentFilter(Intent.ACTION_MAIN)
        f.addCategory(Intent.CATEGORY_HOME)
        f.addCategory(Intent.CATEGORY_DEFAULT)
        d.addPersistentPreferredActivity(admin(ctx), f, c)
      } else {
        d.clearPackagePersistentPreferredActivities(admin(ctx), ctx.packageName)
      }
      true
    } catch (e: Throwable) { false }
  }

  /** 0 = not locked, 1 = pinned, 2 = locked task (kiosk). */
  fun lockTaskState(ctx: Context): Int = try {
    val am = ctx.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
    if (Build.VERSION.SDK_INT >= 23) am.lockTaskModeState else if (am.isInLockTaskMode) 2 else 0
  } catch (e: Throwable) { 0 }

  /**
   * Kiosk: only SafeGuard and the apps the child is allowed to use may run, the home and overview
   * buttons stop working, and the only way out is the parent PIN inside SafeGuard.
   */
  fun startKiosk(ctx: Context, activity: Activity?, allow: List<String>): Boolean {
    if (!isOwner(ctx) || activity == null) return false
    return try {
      val d = dpm(ctx)
      val list = (listOf(ctx.packageName) + allow.filter { it.isNotBlank() && it != ctx.packageName }).distinct()
      d.setLockTaskPackages(admin(ctx), list.toTypedArray())
      if (Build.VERSION.SDK_INT >= 28) d.setLockTaskFeatures(admin(ctx), DevicePolicyManager.LOCK_TASK_FEATURE_NONE)
      activity.runOnUiThread { try { activity.startLockTask() } catch (e: Throwable) { } }
      true
    } catch (e: Throwable) { false }
  }

  fun stopKiosk(ctx: Context, activity: Activity?): Boolean = try {
    activity?.runOnUiThread { try { activity.stopLockTask() } catch (e: Throwable) { } }
    if (isOwner(ctx)) { try { dpm(ctx).setLockTaskPackages(admin(ctx), arrayOf(ctx.packageName)) } catch (e: Throwable) { } }
    true
  } catch (e: Throwable) { false }

  /** Hides the blocked apps and brings back any that were blocked before and are not any more. */
  fun hideApps(ctx: Context, pkgs: List<String>): Int {
    if (!isOwner(ctx)) return 0
    return try {
      val d = dpm(ctx)
      val want = pkgs.filter { it.isNotBlank() && it != ctx.packageName }.toSet()
      for (old in Store.hiddenPkgs(ctx) - want) { try { d.setApplicationHidden(admin(ctx), old, false) } catch (e: Throwable) { } }
      var n = 0
      for (p in want) { try { if (d.setApplicationHidden(admin(ctx), p, true)) n++ } catch (e: Throwable) { } }
      Store.setBlockedPkgs(ctx, want.toList())
      Store.setHiddenPkgs(ctx, want.toList())
      n
    } catch (e: Throwable) { 0 }
  }

  fun launchApp(ctx: Context, pkg: String): Boolean = try {
    val i = ctx.packageManager.getLaunchIntentForPackage(pkg)
    if (i == null) false else {
      i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      ctx.startActivity(i)
      true
    }
  } catch (e: Throwable) { false }

  /** Hides the status and navigation bars so the child never sees the stock Android shell. */
  @Suppress("DEPRECATION")
  fun immersive(activity: Activity?, on: Boolean) {
    val a = activity ?: return
    a.runOnUiThread {
      try {
        val w = a.window
        if (on) {
          if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false)
            val c = w.insetsController
            if (c != null) {
              c.hide(android.view.WindowInsets.Type.statusBars() or android.view.WindowInsets.Type.navigationBars())
              c.systemBarsBehavior = android.view.WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
          } else {
            w.decorView.systemUiVisibility = (View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
              or View.SYSTEM_UI_FLAG_FULLSCREEN
              or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
              or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
              or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
              or View.SYSTEM_UI_FLAG_LAYOUT_STABLE)
          }
          w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        } else {
          if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(true)
            w.insetsController?.show(android.view.WindowInsets.Type.statusBars() or android.view.WindowInsets.Type.navigationBars())
          } else {
            w.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_VISIBLE
          }
          w.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
      } catch (e: Throwable) { }
    }
  }

  fun setStatusBarOff(ctx: Context, on: Boolean): Boolean {
    if (!isOwner(ctx) || Build.VERSION.SDK_INT < 23) return false
    return try { dpm(ctx).setStatusBarDisabled(admin(ctx), on); true } catch (e: Throwable) { false }
  }

  /** Turns the stock lock screen off so the child lands straight in SafeGuard. Not a replacement look. */
  fun setKeyguardOff(ctx: Context, on: Boolean): Boolean {
    if (!isOwner(ctx) || Build.VERSION.SDK_INT < 23) return false
    return try { dpm(ctx).setKeyguardDisabled(admin(ctx), on); true } catch (e: Throwable) { false }
  }

  fun setUninstallBlocked(ctx: Context, on: Boolean): Boolean {
    if (!isOwner(ctx)) return false
    return try { dpm(ctx).setUninstallBlocked(admin(ctx), ctx.packageName, on); true } catch (e: Throwable) { false }
  }

  /** Turns the whole child home on or off in one step, then reports the real state back. */
  fun applyChildHome(ctx: Context, activity: Activity?, on: Boolean): Boolean {
    if (!isOwner(ctx)) return false
    return try {
      Store.setChildHome(ctx, on)
      setHome(ctx, on)
      setStatusBarOff(ctx, on)
      setKeyguardOff(ctx, on)
      setUninstallBlocked(ctx, on)
      immersive(activity, on)
      if (!on) stopKiosk(ctx, activity)
      true
    } catch (e: Throwable) { false }
  }

  /**
   * Gives the phone back: no kiosk, no home role, no hidden apps, then the device owner is dropped
   * and the admin removed. This is the route a parent uses; it needs no factory reset.
   */
  fun release(ctx: Context, activity: Activity?): Boolean = try {
    stopKiosk(ctx, activity)
    immersive(activity, false)
    val d = dpm(ctx)
    if (isOwner(ctx)) {
      try { d.setStatusBarDisabled(admin(ctx), false) } catch (e: Throwable) { }
      try { d.setKeyguardDisabled(admin(ctx), false) } catch (e: Throwable) { }
      try { d.setUninstallBlocked(admin(ctx), ctx.packageName, false) } catch (e: Throwable) { }
      setHome(ctx, false)
      for (h in Store.hiddenPkgs(ctx)) { try { d.setApplicationHidden(admin(ctx), h, false) } catch (e: Throwable) { } }
      Store.setHiddenPkgs(ctx, emptyList())
      Store.setBlockedPkgs(ctx, emptyList())
      Store.setChildHome(ctx, false)
      try { d.setLockTaskPackages(admin(ctx), arrayOf(ctx.packageName)) } catch (e: Throwable) { }
      try { d.clearDeviceOwnerApp(ctx.packageName) } catch (e: Throwable) { }
    }
    // Drop the admin too, so Android stops protecting the app and it can be uninstalled.
    try { d.removeActiveAdmin(admin(ctx)) } catch (e: Throwable) { }
    true
  } catch (e: Throwable) { false }

  /** Device owner admins are not removable by default; this lets `adb shell dpm remove-active-admin` work. */
  fun allowAdminRemoval(ctx: Context): Boolean {
    if (!isOwner(ctx) || Build.VERSION.SDK_INT < 24) return false
    return try { dpm(ctx).setAdminRemovable(admin(ctx), true); true } catch (e: Throwable) { false }
  }

  /** What the app shows the parent: plain facts, no secrets. */
  fun info(ctx: Context): String {
    val o = org.json.JSONObject()
    try {
      o.put("owner", isOwner(ctx))
      o.put("admin", isAdmin(ctx))
      o.put("home", isHome(ctx))
      o.put("lockTask", lockTaskState(ctx))
      o.put("childHome", Store.childHome(ctx))
      o.put("sdk", Build.VERSION.SDK_INT)
      o.put("blocked", org.json.JSONArray(Store.blockedPkgs(ctx).sorted()))
      o.put("pkg", ctx.packageName)
      o.put("adminComponent", ctx.packageName + "/" + SafeGuardAdmin::class.java.name)
    } catch (e: Throwable) { }
    return o.toString()
  }
}
