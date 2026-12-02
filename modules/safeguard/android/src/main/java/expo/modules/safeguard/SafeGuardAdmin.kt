package expo.modules.safeguard

import android.app.admin.DeviceAdminReceiver

/** Registering as device admin makes Android require deactivating it before the app can be uninstalled. */
class SafeGuardAdmin : DeviceAdminReceiver()
