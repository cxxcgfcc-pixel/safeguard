import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';

let active = null; // chat that is open on screen: no notification for it
export const setActiveChat = (id) => { active = id; };
const isWeb = Platform.OS === 'web';

export async function init() {
  try {
    if (isWeb) {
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
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification(title, { body });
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
