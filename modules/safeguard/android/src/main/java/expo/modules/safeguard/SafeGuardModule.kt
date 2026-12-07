package expo.modules.safeguard

import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SafeGuardModule : Module() {
  private val ctx: Context
    get() = appContext.reactContext ?: throw IllegalStateException("No React context")

  override fun definition() = ModuleDefinition {
    Name("SafeGuard")

    Function("isServiceEnabled") {
      val enabled = Settings.Secure.getString(ctx.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: ""
      enabled.contains("expo.modules.safeguard.SafeGuardService")
    }

    Function("openAccessibilitySettings") {
      val i = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      ctx.startActivity(i)
    }

    Function("openAppInfo") {
      val i = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS)
        .setData(android.net.Uri.parse("package:" + ctx.packageName))
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      ctx.startActivity(i)
    }

    Function("setLimitMinutes") { minutes: Int -> Store.setLimitMinutes(ctx, minutes) }
    Function("setExtraKeywords") { words: List<String> -> Store.setExtraKeywords(ctx, words) }
    Function("getUsedSeconds") { Store.usedSeconds(ctx) }
    Function("getAllowedSeconds") { Store.allowedSeconds(ctx) }
    Function("getBlockedCount") { Store.blockedCount(ctx) }
    Function("addBonusMinutes") { minutes: Int -> Store.addBonus(ctx, minutes) }
    Function("resetUsage") { Store.resetUsed(ctx) }

    Function("hasPin") { Store.hasPin(ctx) }
    Function("setPin") { pin: String -> Store.setPin(ctx, pin) }
    Function("checkPin") { pin: String -> Store.checkPin(ctx, pin) }
    Function("getLimitMinutes") { Store.limitMinutes(ctx) }

    Function("setBedtime") { on: Boolean, start: Int, end: Int -> Store.setBedtime(ctx, on, start, end) }
    Function("addBedtimePass") { minutes: Int -> Store.addBedPass(ctx, minutes) }
    Function("getLockReason") { Store.lockReason(ctx) }
    Function("setAppLimits") { json: String -> Store.setAppLimits(ctx, json) }
    Function("getAppUsageJson") { Store.appUsedJson(ctx) }
    Function("setAllowedWords") { words: List<String> -> Store.setAllowedWords(ctx, words) }
    Function("setPinHash") { hash: String -> Store.setPinHash(ctx, hash) }
    Function("getLaunchableApps") {
      val pm = ctx.packageManager
      val q = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
      val arr = org.json.JSONArray()
      for (ri in pm.queryIntentActivities(q, 0)) {
        val o = org.json.JSONObject()
        o.put("pkg", ri.activityInfo.packageName)
        o.put("label", ri.loadLabel(pm).toString())
        arr.put(o)
      }
      arr.toString()
    }

    Function("isAdminActive") {
      val dpm = ctx.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
      dpm.isAdminActive(ComponentName(ctx, SafeGuardAdmin::class.java))
    }

    Function("requestAdmin") {
      val i = Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN)
        .putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, ComponentName(ctx, SafeGuardAdmin::class.java))
        .putExtra(DevicePolicyManager.EXTRA_ADD_EXPLANATION, "Stops SafeGuard from being uninstalled without a parent switching this off first.")
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      ctx.startActivity(i)
    }

    // ---- Device Owner: the child home, kiosk, app blocking. All of it no-ops without device owner.
    Function("deviceOwnerInfo") { DeviceOwner.info(ctx) }
    Function("isDeviceOwner") { DeviceOwner.isOwner(ctx) }
    Function("setChildHome") { on: Boolean -> DeviceOwner.applyChildHome(ctx, appContext.currentActivity, on) }
    Function("startKiosk") { allow: List<String> -> DeviceOwner.startKiosk(ctx, appContext.currentActivity, allow) }
    Function("stopKiosk") { DeviceOwner.stopKiosk(ctx, appContext.currentActivity) }
    Function("setBlockedApps") { pkgs: List<String> -> DeviceOwner.hideApps(ctx, pkgs) }
    Function("getBlockedApps") { org.json.JSONArray(Store.blockedPkgs(ctx).sorted()).toString() }
    Function("launchApp") { pkg: String -> DeviceOwner.launchApp(ctx, pkg) }
    Function("setImmersive") { on: Boolean -> DeviceOwner.immersive(appContext.currentActivity, on) }
    Function("setStatusBarOff") { on: Boolean -> DeviceOwner.setStatusBarOff(ctx, on) }
    Function("setKeyguardOff") { on: Boolean -> DeviceOwner.setKeyguardOff(ctx, on) }
    Function("setUninstallBlocked") { on: Boolean -> DeviceOwner.setUninstallBlocked(ctx, on) }
    Function("releaseDeviceOwner") { DeviceOwner.release(ctx, appContext.currentActivity) }
    Function("allowAdminRemoval") { DeviceOwner.allowAdminRemoval(ctx) }
    Function("setApprovedApps") { json: String -> DeviceOwner.setApproved(ctx, json) }
    Function("installWindow") { pkg: String, minutes: Int -> DeviceOwner.installWindow(ctx, pkg, minutes) }
    Function("closeInstallWindow") { DeviceOwner.closeWindow(ctx) }
    Function("sweepStore") { DeviceOwner.sweep(ctx) }
    Function("lockAccounts") { on: Boolean -> DeviceOwner.lockAccounts(ctx, on) }
    Function("statusInfo") { Status.info(ctx) }
    Function("getNotifications") { Store.notifJson(ctx) }
    Function("setNotifMuted") { pkgs: List<String> -> Store.setNotifMuted(ctx, pkgs) }
    Function("notifAccess") {
      val flat = Settings.Secure.getString(ctx.contentResolver, "enabled_notification_listeners") ?: ""
      flat.contains(ctx.packageName)
    }
    Function("openNotifAccess") {
      val i = Intent(android.provider.Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      ctx.startActivity(i)
    }
    Function("callsInfo") { Calls.info(ctx) }
    Function("setContacts") { json: String -> Calls.setContacts(ctx, json) }
    Function("callNumber") { number: String -> Calls.call(ctx, number) }
    Function("grantCallPerms") { Calls.grantPerms(ctx) }
    Function("startCallGuard") { Calls.startGuard(ctx) }
    Function("stopCallGuard") { Calls.stopGuard() }
    Function("shellInfo") { Shell.info(ctx) }
    Function("setVolume") { v: Int -> Shell.volume(ctx, v) }
    Function("setTorch") { on: Boolean -> Shell.torch(ctx, on) }
    Function("lockScreen") { Shell.lockNow(ctx) }
    Function("setBrightness") { v: Int ->
      Shell.brightnessWindow(this@SafeGuardModule, v)
      Shell.brightnessSystem(ctx, v)
    }
    Function("askWriteSettings") { Shell.askWriteSettings(ctx) }
    Function("openPanel") { kind: String -> Shell.openPanel(ctx, kind) }
    Function("getWallpaper") { Store.wallpaper(ctx) }
    Function("setWallpaper") { w: String -> Store.setWallpaper(ctx, w) }
    Function("wallAllowed") { Store.wallAllowed(ctx) }
    Function("setWallAllowed") { on: Boolean -> Store.setWallAllowed(ctx, on) }
    Function("getHiddenTiles") { Store.hiddenTiles(ctx).joinToString(",") }
    Function("setHiddenTiles") { s: String -> Store.setHiddenTiles(ctx, s.split(",").filter { it.isNotBlank() }) }
  }
}
