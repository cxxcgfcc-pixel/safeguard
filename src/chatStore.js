import { initializeApp, getApps } from 'firebase/app';
import { Platform } from 'react-native';
import { initializeAuth, getAuth, getReactNativePersistence, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut as fbSignOut, onAuthStateChanged, deleteUser, reauthenticateWithCredential, EmailAuthProvider, updatePassword } from 'firebase/auth';
import { initializeFirestore, collection, doc, getDoc, setDoc, updateDoc, addDoc, query, where, orderBy, limitToLast,
  onSnapshot, serverTimestamp, writeBatch, limit, deleteField, getDocs } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import config from './firebaseConfig.json';

let app, auth, db;
if (getApps().length) { app = getApps()[0]; auth = getAuth(app); }
else { app = initializeApp(config); auth = Platform.OS === 'web' ? getAuth(app) : initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) }); }
db = initializeFirestore(app, { experimentalForceLongPolling: true });

const DOMAIN = '@safeguard-chat.app';
export const cleanUsername = (u) => String(u || '').trim().toLowerCase();
export const validUsername = (u) => /^[a-z0-9_]{3,20}$/.test(u);
const emailOf = (u) => cleanUsername(u) + DOMAIN;

// One-time forced re-login on the web (v1): the first time this build opens, sign out the old session, then keep sessions as normal.
export const onAuth = (cb) => {
  let un = () => {}; let dead = false;
  (async () => {
    try {
      if (Platform.OS === 'web') {
        const done = await AsyncStorage.getItem('sg_relogin_v1');
        if (!done) { await AsyncStorage.setItem('sg_relogin_v1', '1'); await fbSignOut(auth).catch(() => {}); }
      }
    } catch (e) { /* ignore */ }
    if (!dead) un = onAuthStateChanged(auth, cb);
  })();
  return () => { dead = true; un(); };
};
export const signOut = () => fbSignOut(auth);
export const me = () => auth.currentUser;

export async function signIn(username, password) {
  await signInWithEmailAndPassword(auth, emailOf(username), password);
}

/** role: 'parent' | 'child'. A child must give the username of an existing parent. */
export async function signUp({ username, password, name, phone, role, parentUsername }) {
  const u = cleanUsername(username);
  let parentUid = null;
  const cred = await createUserWithEmailAndPassword(auth, emailOf(u), password);
  const uid = cred.user.uid;
  try {
    if (role === 'child') {
      const p = await getDoc(doc(db, 'usernames', cleanUsername(parentUsername)));
      if (!p.exists()) throw new Error('parent-not-found');
      parentUid = p.data().uid;
      const pu = await getDoc(doc(db, 'users', parentUid));
      if (!pu.exists() || pu.data().role !== 'parent') throw new Error('parent-not-found');
    }
    const b = writeBatch(db);
    b.set(doc(db, 'usernames', u), { uid });
    b.set(doc(db, 'users', uid), { username: u, name: name.trim(), role, parentUid, createdAt: serverTimestamp() });
    b.set(doc(db, 'users', uid, 'private', 'info'), { phone: String(phone || '').trim(), phoneVerified: false });
    await b.commit();
  } catch (e) {
    try { await deleteUser(cred.user); } catch (x) { /* ignore */ }
    throw e;
  }
}

export async function getProfile(uid) {
  const d = await getDoc(doc(db, 'users', uid));
  return d.exists() ? { uid, ...d.data() } : null;
}
/** exact-match lookup. Never returns the phone number. */
export async function findUser(username) {
  const d = await getDoc(doc(db, 'usernames', cleanUsername(username)));
  if (!d.exists()) return null;
  return getProfile(d.data().uid);
}
export function listChildren(parentUid, cb, onErr) {
  return onSnapshot(query(collection(db, 'users'), where('parentUid', '==', parentUid)),
    (snap) => cb(snap.docs.map((x) => ({ uid: x.id, ...x.data() }))), onErr);
}

/** Verified badges: documents in the read-only 'badges' collection, keyed by uid. Nobody can write them from the app. */
export function listenBadges(cb) {
  try {
    return onSnapshot(collection(db, 'badges'), (snap) => {
      const set = {};
      snap.docs.forEach((d) => { const v = d.data() || {}; if (v.verified) set[d.id] = true; });
      cb(set);
    }, () => cb({}));
  } catch (e) { cb({}); return () => {}; }
}
export const chatIdOf = (a, b) => [a, b].sort().join('_');
export async function openChat(mine, other) {
  const id = chatIdOf(mine.uid, other.uid);
  const ref = doc(db, 'chats', id);
  try { const snap = await getDoc(ref); if (snap.exists()) return id; } catch (e) { /* not created yet */ }
  const watchers = [mine.parentUid, other.parentUid].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
  await setDoc(ref, {
    participants: [mine.uid, other.uid].sort(), watchers,
    names: { [mine.uid]: mine.name, [other.uid]: other.name },
    users: { [mine.uid]: mine.username, [other.uid]: other.username },
    status: 'pending', requester: mine.uid,
    last: '', updatedAt: serverTimestamp(),
  });
  return id;
}
const sortChats = (docs) => docs.map((x) => ({ id: x.id, ...x.data() })).sort((a, b) => ((b.updatedAt && b.updatedAt.seconds) || 0) - ((a.updatedAt && a.updatedAt.seconds) || 0));
export function listMyChats(uid, cb, onErr) {
  return onSnapshot(query(collection(db, 'chats'), where('participants', 'array-contains', uid)), (s) => cb(sortChats(s.docs)), onErr);
}
export function listWatchedChats(uid, cb, onErr) {
  return onSnapshot(query(collection(db, 'chats'), where('watchers', 'array-contains', uid)), (s) => cb(sortChats(s.docs)), onErr);
}
const col = (k) => (k === 'group' ? 'groups' : 'chats');
export function listenMessages(chatId, cb, onErr, kind) {
  const q = query(collection(db, col(kind), chatId, 'messages'), orderBy('createdAt'), limitToLast(200));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), onErr);
}
export async function sendMessage(chatId, mine, m, preview, kind) {
  await addDoc(collection(db, col(kind), chatId, 'messages'), { from: mine.uid, name: mine.name, ...m, createdAt: serverTimestamp() });
  await updateDoc(doc(db, col(kind), chatId), { last: preview || '', updatedAt: serverTimestamp() });
}
export async function respond(chatId, accept) {
  await updateDoc(doc(db, 'chats', chatId), { status: accept ? 'active' : 'declined' });
}
export function listenChat(id, cb, onErr) { return onSnapshot(doc(db, 'chats', id), (s) => cb(s.exists() ? s.data() : null), onErr); }

// ---- groups: members are picked from accepted friends when the group is created
export async function createGroup(mine, name, friendUids) {
  const profiles = await Promise.all(friendUids.map((u) => getProfile(u)));
  const all = [mine, ...profiles.filter(Boolean)];
  const members = all.map((p) => p.uid);
  const watchers = all.map((p) => p.parentUid).filter(Boolean).filter((v, i, a) => a.indexOf(v) === i);
  const names = {}; all.forEach((p) => { names[p.uid] = p.name; });
  const ref = await addDoc(collection(db, 'groups'), { name: name.trim(), owner: mine.uid, members, memberNames: names, watchers, last: '', updatedAt: serverTimestamp() });
  return ref.id;
}
export function listMyGroups(uid, cb, onErr) {
  return onSnapshot(query(collection(db, 'groups'), where('members', 'array-contains', uid)), (s) => cb(sortChats(s.docs)), onErr);
}
export function listWatchedGroups(uid, cb, onErr) {
  return onSnapshot(query(collection(db, 'groups'), where('watchers', 'array-contains', uid)), (s) => cb(sortChats(s.docs)), onErr);
}
// ---- status: text only, shown for 24 hours (filtered in the app), audience = accepted friends
export async function postStatus(mine, text, friendUids, media) {
  await addDoc(collection(db, 'statuses'), {
    uid: mine.uid, name: mine.name, text: text.trim().slice(0, 300), ...(media ? { media } : {}),
    audience: [mine.uid, ...friendUids], watchers: mine.parentUid ? [mine.parentUid] : [], createdAt: serverTimestamp(),
  });
}
export function listStatuses(uid, cb, onErr) {
  return onSnapshot(query(collection(db, 'statuses'), where('audience', 'array-contains', uid), limit(200)), (s) => {
    const cut = Date.now() - 24 * 3600 * 1000;
    cb(s.docs.map((x) => ({ id: x.id, ...x.data() })).filter((x) => x.createdAt && x.createdAt.toMillis() > cut)
      .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis()));
  }, onErr);
}
export function listWatchedStatuses(uid, cb, onErr) {
  return onSnapshot(query(collection(db, 'statuses'), where('watchers', 'array-contains', uid), limit(200)), (s) => {
    const cut = Date.now() - 24 * 3600 * 1000;
    cb(s.docs.map((x) => ({ id: x.id, ...x.data() })).filter((x) => x.createdAt && x.createdAt.toMillis() > cut)
      .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis()));
  }, onErr);
}

// ---- notifications: calls onMsg for every NEW message from someone else (chats, groups) and new friend requests
export function watchIncoming(uid, onMsg) {
  const start = Date.now() - 3000;
  const subs = new Map();
  const attach = (id, kind, title) => {
    const key = kind + id;
    if (subs.has(key)) return;
    const q = query(collection(db, col(kind), id, 'messages'), orderBy('createdAt'), limitToLast(1));
    subs.set(key, onSnapshot(q, (snap) => {
      snap.docChanges().forEach((c) => {
        if (c.type !== 'added') return;
        const d = c.doc.data();
        if (d.from === uid || !d.createdAt || d.createdAt.toMillis() < start) return;
        onMsg({ chatId: id, kind, title, from: d.name, m: d });
      });
    }, () => {}));
  };
  let seen = null;
  const stopChats = onSnapshot(query(collection(db, 'chats'), where('participants', 'array-contains', uid)), (s) => {
    const ids = new Set();
    s.docs.forEach((x) => {
      const c = x.data(); ids.add(x.id);
      const other = c.participants.find((p) => p !== uid);
      const name = (c.names && c.names[other]) || 'Chat';
      if (c.status === 'active') attach(x.id, 'chat', name);
      if (seen && !seen.has(x.id) && c.status === 'pending' && c.requester !== uid) onMsg({ request: true, chatId: x.id, from: name });
    });
    seen = ids;
  }, () => {});
  const stopGroups = onSnapshot(query(collection(db, 'groups'), where('members', 'array-contains', uid)), (s) => {
    s.docs.forEach((x) => attach(x.id, 'group', x.data().name));
  }, () => {});
  return () => { stopChats(); stopGroups(); subs.forEach((f) => f()); subs.clear(); };
}

// ---- family controls: parent writes controls/{child}; child device reads them and reports back
// ---------- Design config (owner only) ----------
// The server checks the verified uid and validates every value before the app writes here.
// Rules let only the owner write these two places; everyone signed in may read the look.
const DESIGN_KEYS = ['accent', 'accent2', 'bubbleOut', 'bubbleIn', 'bg', 'radiusFactor', 'wallpaper', 'mode', 'title', 'aiName', 'aiEmoji'];
const designValues = (d) => {
  const o = {};
  DESIGN_KEYS.forEach((k) => { if (d && d[k] !== undefined && d[k] !== null) o[k] = d[k]; });
  return o;
};
export const listenDesign = (cb) => onSnapshot(doc(db, 'design', 'main'), (sn) => cb(sn.exists() ? sn.data() : null), () => {});
export async function saveDesign(uid, patch) {
  const ref = doc(db, 'design', 'main');
  const cur = await getDoc(ref);
  const data = cur.exists() ? cur.data() : {};
  const prev = designValues(data);
  const history = (Array.isArray(data.history) ? data.history : []).slice(-19).concat([{ at: Date.now(), by: uid, prev }]);
  await setDoc(ref, { ...patch, history, updatedAt: serverTimestamp(), updatedBy: uid }, { merge: true });
  try { await addDoc(collection(db, 'design_log'), { at: serverTimestamp(), by: uid, patch, prev }); } catch (e) { /* the look still changed */ }
  return patch;
}
export async function undoDesign(uid) {
  const ref = doc(db, 'design', 'main');
  const cur = await getDoc(ref);
  if (!cur.exists()) return null;
  const data = cur.data();
  const history = (Array.isArray(data.history) ? data.history : []).slice();
  if (!history.length) return null;
  const last = history.pop();
  const restored = last && last.prev ? last.prev : {};
  const clear = {};
  DESIGN_KEYS.forEach((k) => { clear[k] = deleteField(); });
  await setDoc(ref, { ...clear, ...restored, history, updatedAt: serverTimestamp(), updatedBy: uid }, { merge: true });
  try { await addDoc(collection(db, 'design_log'), { at: serverTimestamp(), by: uid, undo: true, patch: restored }); } catch (e) { /* ignore */ }
  return restored;
}
export const saveControls = (childUid, patch) =>
  setDoc(doc(db, 'controls', childUid), { ...patch, updatedAt: serverTimestamp() }, { mergeFields: [...Object.keys(patch), 'updatedAt'] });
export const listenControls = (uid, cb) => onSnapshot(doc(db, 'controls', uid), (s) => cb(s.exists() ? s.data() : null), () => {});
export const listenDevice = (uid, cb) => onSnapshot(doc(db, 'devices', uid), (s) => cb(s.exists() ? s.data() : null), () => {});
export const listenReports = (uid, cb) =>
  onSnapshot(query(collection(db, 'reports', uid, 'days'), orderBy('day'), limitToLast(7)), (s) => cb(s.docs.map((x) => x.data())), () => {});
export async function writeHeartbeat(uid, parentUid, d, day, report) {
  await setDoc(doc(db, 'devices', uid), { ...d, parentUid: parentUid || null, lastSeen: serverTimestamp() }, { merge: true });
  await setDoc(doc(db, 'reports', uid, 'days', day), { ...report, day, parentUid: parentUid || null }, { merge: true });
}
export const saveToken = (uid, token) => setDoc(doc(db, 'tokens', uid), { token, updatedAt: serverTimestamp() });

// ---- requests: a child asks, the parent answers ----
// The child can only write its own device doc, so the ask lands there. The parent answers in
// controls/{childUid}, which the child already reads. No rules change needed.
export const askParent = (childUid, ask) =>
  setDoc(doc(db, 'devices', childUid), { ['asks.' + ask.id]: { ...ask, at: Date.now() } }, { merge: true });
export const clearAsk = (childUid, id) =>
  setDoc(doc(db, 'devices', childUid), { ['asks.' + id]: deleteField() }, { merge: true });
export const answerAsk = (childUid, id, answer, ask) => {
  const a = ask || {};
  return setDoc(doc(db, 'controls', childUid), { ['askAnswers.' + id]: { answer, pkg: a.pkg || '', name: a.name || '', kind: a.kind || 'app', minutes: a.minutes || 0, at: Date.now() } }, { merge: true });
};

// ---- reactions and "delete for everyone" (needs the rules in firestore-rules-additions.txt)
export const reactMessage = (chatId, kind, id, uid, emoji, remove) =>
  updateDoc(doc(db, col(kind), chatId, 'messages', id), { ['reactions.' + uid]: remove ? deleteField() : emoji });
export const deleteMessage = (chatId, kind, id) =>
  updateDoc(doc(db, col(kind), chatId, 'messages', id), { deleted: true, text: '', data: deleteField(), replyTo: deleteField() });

/** own profile fields only (name, bio, photo). Never role/parent. */
export async function updateProfile(uid, patch) {
  const p = {};
  if (typeof patch.name === 'string') p.name = patch.name.trim().slice(0, 40);
  if (typeof patch.bio === 'string') p.bio = patch.bio.trim().slice(0, 140);
  if (typeof patch.photo === 'string') p.photo = patch.photo.length < 60000 ? patch.photo : '';
  await updateDoc(doc(db, 'users', uid), p);
}
export async function changePassword(username, oldPw, newPw) {
  const u = auth.currentUser;
  await reauthenticateWithCredential(u, EmailAuthProvider.credential(emailOf(username), oldPw));
  await updatePassword(u, newPw);
}

export const getIdToken = () => (auth.currentUser ? auth.currentUser.getIdToken() : Promise.resolve(null));

// ---- story views and reactions (needs the statuses/{id}/views rule; fails quietly without it)
export async function markViewed(statusId, mine) {
  await setDoc(doc(db, 'statuses', statusId, 'views', mine.uid), { uid: mine.uid, name: mine.name || mine.username || '', at: serverTimestamp() }, { merge: true });
}
export async function reactStatus(statusId, mine, emoji) {
  await setDoc(doc(db, 'statuses', statusId, 'views', mine.uid), { uid: mine.uid, name: mine.name || mine.username || '', reaction: emoji, at: serverTimestamp() }, { merge: true });
}
export function listViews(statusId, cb, onErr) {
  return onSnapshot(collection(db, 'statuses', statusId, 'views'), (s) => cb(s.docs.map((x) => x.data())), onErr || (() => {}));
}
