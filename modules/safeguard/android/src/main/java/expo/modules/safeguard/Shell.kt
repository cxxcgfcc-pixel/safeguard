package expo.modules.safeguard

import android.app.admin.DevicePolicyManager
import android.content.Context
import android.content.Intent
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import android.media.AudioManager
import android.provider.AlarmClock
import android.provider.MediaStore
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * The pieces the child shell's control centre needs: volume, torch, screen off, brightness and
 * opening the real Android panels for the switches no app is allowed to flip itself.
 * Every call answers true only when the phone really did it, so the tile can say so instead of
 * pretending. The emulator has no torch and no cellular, and those tiles say "not on this device".
 */
object Shell {
  private var torchId: String? = null

  fun volume(ctx: Context, percent: Int): Boolean = try {
    val am = ctx.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    val max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
    val v = Math.round(max * (percent.coerceIn(0, 100) / 100f))
    am.setStreamVolume(AudioManager.STREAM_MUSIC, v, 0)
    true
  } catch (e: Throwable) { false }

  fun volumeGet(ctx: Context): Int = try {
    val am = ctx.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    val max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
    Math.round(am.getStreamVolume(AudioManager.STREAM_MUSIC) * 100f / max)
  } catch (e: Throwable) { 50 }

  private fun cameraWithFlash(ctx: Context): String? {
    return try {
      val cm = ctx.getSystemService(Context.CAMERA_SERVICE) as CameraManager
      for (id in cm.cameraIdList) {
        val ch = cm.getCameraCharacteristics(id)
        val flash = ch.get(CameraCharacteristics.FLASH_INFO_AVAILABLE) ?: false
        val facing = ch.get(CameraCharacteristics.LENS_FACING)
        if (flash && facing == CameraCharacteristics.LENS_FACING_BACK) return id
      }
      null
    } catch (e: Throwable) { null }
  }

  fun hasTorch(ctx: Context): Boolean = cameraWithFlash(ctx) != null

  fun torch(ctx: Context, on: Boolean): Boolean {
    return try {
      val id = torchId ?: cameraWithFlash(ctx) ?: return false
      torchId = id
      val cm = ctx.getSystemService(Context.CAMERA_SERVICE) as CameraManager
      cm.setTorchMode(id, on)
      true
    } catch (e: Throwable) { false }
  }

  fun lockNow(ctx: Context): Boolean {
    return try {
      val dpm = ctx.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
      if (!dpm.isDeviceOwnerApp(ctx.packageName)) return false
      dpm.lockNow()
      true
    } catch (e: Throwable) { false }
  }

  /** Screen brightness for SafeGuard's own window. Works without any permission. */
  fun brightnessWindow(m: Module, percent: Int): Boolean {
    return try {
      val a = m.appContext.currentActivity ?: return false
      a.runOnUiThread {
        val lp = a.window.attributes
        lp.screenBrightness = (percent.coerceIn(5, 100) / 100f)
        a.window.attributes = lp
      }
      true
    } catch (e: Throwable) { false }
  }

  /** Whole-phone brightness. Needs the one-time "modify system settings" grant. */
  fun brightnessSystem(ctx: Context, percent: Int): Boolean = try {
    if (!Settings.System.canWrite(ctx)) false
    else {
      Settings.System.putInt(ctx.contentResolver, Settings.System.SCREEN_BRIGHTNESS,
        Math.round(255 * (percent.coerceIn(5, 100) / 100f)))
      true
    }
  } catch (e: Throwable) { false }

  fun askWriteSettings(ctx: Context): Boolean = try {
    val i = Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS)
    i.data = android.net.Uri.parse("package:" + ctx.packageName)
    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    ctx.startActivity(i)
    true
  } catch (e: Throwable) { false }

  /**
   * Open the panel Android owns for switches an app may not flip: wifi, bluetooth, airplane.
   * On Android 10+ the quick panels are the honest answer; older phones fall back to settings.
   */
  fun openPanel(ctx: Context, kind: String): Boolean {
    val tries = when (kind) {
      "wifi" -> listOf(
        Intent("android.settings.panel.action.WIFI"),
        Intent("android.settings.panel.action.INTERNET_CONNECTIVITY"),
        Intent(Settings.ACTION_WIFI_SETTINGS))
      "bluetooth" -> listOf(
        Intent("android.settings.panel.action.BLUETOOTH"),
        Intent(Settings.ACTION_BLUETOOTH_SETTINGS))
      "airplane" -> listOf(
        Intent("android.settings.panel.action.AIRPLANE_MODE"),
        Intent(Settings.ACTION_AIRPLANE_MODE_SETTINGS))
      "data" -> listOf(Intent(Settings.ACTION_DATA_ROAMING_SETTINGS), Intent(Settings.ACTION_WIRELESS_SETTINGS))
      "volume" -> listOf(Intent("android.settings.panel.action.VOLUME"))
      "nfc" -> listOf(Intent("android.settings.panel.action.NFC"), Intent(Settings.ACTION_NFC_SETTINGS))
      "battery" -> listOf(Intent(Settings.ACTION_BATTERY_SAVER_SETTINGS))
      "focus" -> listOf(Intent(Settings.ACTION_ZEN_MODE_PRIORITY_SETTINGS), Intent(Settings.ACTION_SOUND_SETTINGS))
      "camera" -> listOf(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA))
      "clock" -> listOf(Intent(AlarmClock.ACTION_SHOW_ALARMS))
      "settings" -> listOf(Intent(Settings.ACTION_SETTINGS))
      else -> emptyList()
    }
    for (i in tries) {
      try {
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        ctx.startActivity(i)
        return true
      } catch (e: Throwable) { }
    }
    return false
  }

  fun info(ctx: Context): String {
    val o = org.json.JSONObject()
    try {
      o.put("torch", hasTorch(ctx))
      o.put("volume", volumeGet(ctx))
      o.put("canWrite", Settings.System.canWrite(ctx))
      o.put("sdk", android.os.Build.VERSION.SDK_INT)
    } catch (e: Throwable) { }
    return o.toString()
  }
}
