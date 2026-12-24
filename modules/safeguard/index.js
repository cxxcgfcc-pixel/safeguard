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
export const vpnStatus = safe('vpnStatus', false);
export const vpnRequest = safe('vpnRequest', false);
export const vpnStart = safe('vpnStart', false);
export const vpnStop = safe('vpnStop', false);
