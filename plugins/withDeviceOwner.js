// Makes the app usable as the phone's home screen (Device Owner mode).
// Expo regenerates the native Android project from app.json on every build, so the extra
// manifest entries live here instead of in a generated file that would be overwritten.
const { withAndroidManifest, AndroidConfig } = require('@expo/config-plugins');

const NAME = 'android:name';

function addPermissions(modResults) {
  // modResults is the parsed XML root: { manifest: { $, 'uses-permission': [...] } }
  const manifest = modResults.manifest;
  manifest['uses-permission'] = manifest['uses-permission'] || [];
  const want = [
    // A device owner must be able to see every installed app to hide the blocked ones.
    'android.permission.QUERY_ALL_PACKAGES',
    // Keep the child home applied after a reboot.
    'android.permission.RECEIVE_BOOT_COMPLETED',
    // Whole-phone brightness: without this the "modify system settings" grant is not even offered.
    'android.permission.WRITE_SETTINGS',
  ];
  for (const p of want) {
    if (!manifest['uses-permission'].some((u) => u.$ && u.$[NAME] === p)) {
      manifest['uses-permission'].push({ $: { [NAME]: p } });
    }
  }
}

function addHomeIntent(activity) {
  activity['intent-filter'] = activity['intent-filter'] || [];
  const has = activity['intent-filter'].some((f) =>
    (f.category || []).some((c) => c.$ && c.$[NAME] === 'android.intent.category.HOME'));
  if (has) return;
  activity['intent-filter'].push({
    action: [{ $: { [NAME]: 'android.intent.action.MAIN' } }],
    category: [
      { $: { [NAME]: 'android.intent.category.HOME' } },
      { $: { [NAME]: 'android.intent.category.DEFAULT' } },
    ],
  });
}

module.exports = function withDeviceOwner(config) {
  return withAndroidManifest(config, (cfg) => {
    addPermissions(cfg.modResults);
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(cfg.modResults);
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(cfg.modResults);
    // A home screen must be a single task, or Android opens a second copy of the app.
    activity.$['android:launchMode'] = 'singleTask';
    activity.$['android:configChanges'] =
      activity.$['android:configChanges'] || 'keyboard|keyboardHidden|orientation|screenSize|uiMode';
    addHomeIntent(activity);
    if (app) app.$['android:largeHeap'] = app.$['android:largeHeap'] || 'true';
    return cfg;
  });
};
