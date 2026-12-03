import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

let active = null; // chat that is open on screen: no notification for it
export const setActiveChat = (id) => { active = id; };
const isWeb = Platform.OS === 'web';
const toastFns = new Set();
export const onToast = (fn) => { toastFns.add(fn); return () => toastFns.delete(fn); };

export async function init() {
  try {
    if (isWeb) {
      try { if (typeof navigator !== 'undefined' && navigator.serviceWorker) navigator.serviceWorker.register('/sw.js').catch(() => {}); } catch (e) { /* ignore */ }
      if (typeof document !== 'undefined' && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        // browsers only allow the permission prompt after a tap/click
        document.addEventListener('click', () => { try { Notification.requestPermission(); } catch (e) { /* ignore */ } }, { once: true });
      }
      return;
    }
    Notifications.setNotificationHandler({ handleNotification: async (n) => {
      const d = n.request.content.data || {};
      return { shouldShowAlert: !(d.chatId && d.chatId === active), shouldPlaySound: true, shouldSetBadge: false };
    } });
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('messages', { name: 'Messages', importance: Notifications.AndroidImportance.HIGH, vibrationPattern: [0, 200, 100, 200] });
    }
    const p = await Notifications.getPermissionsAsync();
    if (!p.granted) await Notifications.requestPermissionsAsync();
  } catch (e) { /* notifications are optional */ }
}

export async function show(title, body, chatId) {
  if (chatId && chatId === active) return;
  try {
    if (isWeb) {
      toastFns.forEach((f) => { try { f({ title, body }); } catch (e) { /* ignore */ } }); // in-page banner always works
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try { new Notification(title, { body }); }
        catch (e) { // phones: only the service worker can show notifications
          try { navigator.serviceWorker.ready.then((r) => r.showNotification(title, { body })); } catch (x) { /* ignore */ }
        }
      }
      return;
    }
    await Notifications.scheduleNotificationAsync({ content: { title, body, sound: true }, trigger: null });
  } catch (e) { /* ignore */ }
}

// Expo push token for real push (works when the app is closed). Needs the server side in functions/ and FCM set up.
export async function registerPush() {
  if (isWeb) return null;
  try {
    const p = await Notifications.getPermissionsAsync();
    if (!p.granted) return null;
    const projectId = (Constants.expoConfig && Constants.expoConfig.extra && Constants.expoConfig.extra.eas && Constants.expoConfig.extra.eas.projectId) || (Constants.easConfig && Constants.easConfig.projectId);
    const t = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    return t.data;
  } catch (e) { return null; }
}

// Closed-app push: sends this device's FCM token to our server (the server stores it, no Firestore rules needed).
let pushSent = '';
async function postToken(getIdToken, token, platform) {
  if (!token || pushSent === platform + token) return;
  try {
    const r = await fetch('/api/push/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: await getIdToken(), token, platform }) });
    if (r.ok) pushSent = platform + token;
  } catch (e) { /* retried on next sign-in */ }
}
export async function registerServerPush(getIdToken) {
  try {
    if (!isWeb || typeof window === 'undefined') return;
    if (window.__SGAPP) { // inside the Android app: the native side hands over its FCM token
      const go = () => postToken(getIdToken, window.__SGPUSHTOKEN, 'android');
      go(); window.addEventListener('sgpush', go); return;
    }
    if (!('serviceWorker' in navigator) || typeof Notification === 'undefined') return;
    const run = async () => {
      if (Notification.permission !== 'granted') return;
      const { isSupported, getMessaging, getToken } = require('firebase/messaging');
      if (!(await isSupported())) return;
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const t = await getToken(getMessaging(require('firebase/app').getApp()), { serviceWorkerRegistration: reg });
      await postToken(getIdToken, t, 'web');
    };
    if (Notification.permission === 'default') document.addEventListener('click', () => setTimeout(() => run().catch(() => {}), 1500), { once: true });
    await run();
  } catch (e) { /* push is optional */ }
}
