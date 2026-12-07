# SafeGuard Kids as the phone (Android Device Owner)

This turns SafeGuard into the phone's own home screen for the child: its own clock, its own app
grid, its own look, no stock Android launcher, no settings, no uninstall. It is a **one-time setup
on a freshly reset phone**, done from a computer with adb. The app cannot give itself this power,
by design: Android only accepts a device owner on a phone that has no accounts yet.

## What it does

| Piece | What the child sees |
| --- | --- |
| Child home | SafeGuard's own home screen: clock, time-left ring, chat button, app grid |
| Home role | Pressing home goes to SafeGuard, never to the stock launcher |
| Kiosk (lock task) | Status bar and navigation bar hidden, home/overview buttons do nothing |
| App blocking | Chosen apps disappear from the phone entirely (`setApplicationHidden`) |
| Screen time | Already enforced by the accessibility service; the child home shows the time left |
| No uninstall | Device owner apps cannot be uninstalled, and the admin cannot be switched off by the child |
| Lock screen | Switched **off** so the child lands straight in SafeGuard |

**Not possible without a custom ROM:** the device lock screen itself cannot be restyled or
replaced. Android draws it before any app runs. We can only disable it.

## Before you start

- A phone you can factory reset (everything on it is erased), **or** an Android emulator.
- A computer with `adb` (Android platform-tools).
- The SafeGuard APK installed on the phone **before** the phone gets a Google account.

## Real phone

1. Back up anything you need. Factory reset the phone (Settings -> System -> Reset -> Erase all data).
2. On the first-start screen, **skip** adding a Google account and skip restoring a backup.
   A device owner can only be set while the phone has no accounts and no other users.
3. Enable Developer options: Settings -> About phone -> tap "Build number" seven times.
4. Enable USB debugging: Settings -> System -> Developer options -> USB debugging.
5. Connect the phone to the computer, accept the "Allow USB debugging" prompt.
6. Install the APK, then run:

```
adb install -r safeguard.apk
adb shell dpm set-device-owner com.safeguard.app/expo.modules.safeguard.SafeGuardAdmin
```

The answer must be `Success: Device owner set to package ComponentInfo{...}`. If it says
`Not allowed to set the device owner because there are already some accounts on the device`,
factory reset and skip the account step.

7. Open SafeGuard. The parent sets the 4-digit PIN, then in **Protect -> 3. Locked home** taps
   **Turn child home on**. From then on the phone boots into SafeGuard.

## Emulator (no phone needed)

1. Install Android Studio, open Device Manager, create a **Pixel** AVD with Android 11 (API 30) or
   newer, and start it.
2. Install the APK and set the owner:

```
adb install -r safeguard.apk
adb shell dpm set-device-owner com.safeguard.app/expo.modules.safeguard.SafeGuardAdmin
```

(Correct component: `com.safeguard.app/expo.modules.safeguard.SafeGuardAdmin`.)

A fresh AVD has no accounts, so the command succeeds straight away. This is the route to show the
judging panel: the whole child experience runs in the emulator window.

## Removing it

1. **In the app (recommended, no factory reset):** Protect -> 3. Locked home -> **Remove device
   owner**, confirm with the parent PIN. This stops kiosk, gives the home screen back to Android,
   brings back every hidden app, drops the device owner and removes the admin. The app can then be
   uninstalled like any other.
2. **From the computer:** `adb shell dpm remove-active-admin
   com.safeguard.app/expo.modules.safeguard.SafeGuardAdmin`. This needs the admin to be marked
   removable, which the app does automatically once it is the owner. Works on most phones; some
   manufacturers refuse and then route 1 or 3 is needed.
3. **Last resort:** factory reset. Always works, erases everything.

## Honest limits

- Nothing here has been run on a real phone yet. The code compiles and the manifest is generated
  correctly, but the kiosk, hidden bars and hidden apps still need one run on a device or emulator.
- Some manufacturers (Xiaomi, Huawei, Samsung with heavy skins) restrict parts of device owner.
  A stock Android phone or an emulator is the safe demo.
- The accessibility service still does the screen-time counting and the bad-word blocking; device
  owner adds the shell, not the content filter.
