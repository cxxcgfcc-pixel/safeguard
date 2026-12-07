import { requireOptionalNativeModule } from 'expo';

// null in Expo Go or on a build without the native module
const Native = requireOptionalNativeModule('SafeGuard');
export const available = !!Native;

const safe = (fn, fallback) => (...a) => { try { return Native ? Native[fn](...a) : fallback; } catch { return fallback; } };

export const isServiceEnabled = safe('isServiceEnabled', false);
export const openAccessibilitySettings = safe('openAccessibilitySettings', undefined);
export const openAppInfo = safe('openAppInfo', undefined);
export const setLimitMinutes = safe('setLimitMinutes', undefined);
export const setExtraKeywords = safe('setExtraKeywords', undefined);
export const getUsedSeconds = safe('getUsedSeconds', 0);
export const getAllowedSeconds = safe('getAllowedSeconds', 3600);
export const getBlockedCount = safe('getBlockedCount', 0);
export const addBonusMinutes = safe('addBonusMinutes', undefined);
export const resetUsage = safe('resetUsage', undefined);
export const hasPin = safe('hasPin', false);
export const setPin = safe('setPin', undefined);
export const checkPin = safe('checkPin', false);
export const getLimitMinutes = safe('getLimitMinutes', 60);
export const isAdminActive = safe('isAdminActive', false);
export const requestAdmin = safe('requestAdmin', undefined);
export const setBedtime = safe('setBedtime', undefined);
export const addBedtimePass = safe('addBedtimePass', undefined);
export const getLockReason = safe('getLockReason', '');
export const setAppLimits = safe('setAppLimits', undefined);
export const getAppUsageJson = safe('getAppUsageJson', '{}');
export const setAllowedWords = safe('setAllowedWords', undefined);
export const setPinHash = safe('setPinHash', undefined);
export const getLaunchableApps = safe('getLaunchableApps', '[]');

// ---- Device Owner (Android only; every call returns a harmless default without it)
export const deviceOwnerInfo = safe('deviceOwnerInfo', '{}');
export const isDeviceOwner = safe('isDeviceOwner', false);
export const setChildHome = safe('setChildHome', false);
export const startKiosk = safe('startKiosk', false);
export const stopKiosk = safe('stopKiosk', false);
export const setBlockedApps = safe('setBlockedApps', 0);
export const getBlockedApps = safe('getBlockedApps', '[]');
export const launchApp = safe('launchApp', false);
export const setImmersive = safe('setImmersive', undefined);
export const setStatusBarOff = safe('setStatusBarOff', false);
export const setKeyguardOff = safe('setKeyguardOff', false);
export const setUninstallBlocked = safe('setUninstallBlocked', false);
export const releaseDeviceOwner = safe('releaseDeviceOwner', false);
export const allowAdminRemoval = safe('allowAdminRemoval', false);
export const setApprovedApps = safe('setApprovedApps', false);
export const installWindow = safe('installWindow', false);
export const closeInstallWindow = safe('closeInstallWindow', 0);
export const sweepStore = safe('sweepStore', undefined);
export const lockAccounts = safe('lockAccounts', false);
export const statusInfo = safe('statusInfo', '{}');
export const getNotifications = safe('getNotifications', '[]');
export const setNotifMuted = safe('setNotifMuted', undefined);
export const notifAccess = safe('notifAccess', false);
export const openNotifAccess = safe('openNotifAccess', undefined);
export const callsInfo = safe('callsInfo', '{}');
export const setContacts = safe('setContacts', false);
export const callNumber = safe('callNumber', false);
export const grantCallPerms = safe('grantCallPerms', 0);
export const startCallGuard = safe('startCallGuard', undefined);
export const stopCallGuard = safe('stopCallGuard', undefined);

export const shellInfo = safe('shellInfo', '{}');
export const setVolume = safe('setVolume', false);
export const setTorch = safe('setTorch', false);
export const lockScreen = safe('lockScreen', false);
export const setBrightness = safe('setBrightness', false);
export const askWriteSettings = safe('askWriteSettings', false);
export const openPanel = safe('openPanel', false);
export const getWallpaper = safe('getWallpaper', 'stars');
export const setWallpaper = safe('setWallpaper', false);
export const wallAllowed = safe('wallAllowed', true);
export const setWallAllowed = safe('setWallAllowed', false);
export const getHiddenTiles = safe('getHiddenTiles', '');
export const setHiddenTiles = safe('setHiddenTiles', false);
