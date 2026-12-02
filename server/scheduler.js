// Server-side scheduled messages. No dependencies: Firestore REST + service-account JWT (node crypto).
// Needs env FIREBASE_SA (service account JSON). Without it the feature reports "unavailable" and the app falls back to on-device scheduling.
const crypto = require('crypto');
const { containsProfanity } = require('../src/filters');
const cfg = require('../src/firebaseConfig.json');
const PID = cfg.projectId;
const DB = `https://firestore.googleapis.com/v1/projects/${PID}/databases/(default)/documents`;
let SA = null;
try { SA = process.env.FIREBASE_SA ? JSON.parse(process.env.FIREBASE_SA) : null; } catch (e) { SA = null; }
const enabled = () => !!SA;
let tok = { v: '', exp: 0 };
const b64 = (x) => Buffer.from(x).toString('base64url');
async function token() {
  if (tok.v && Date.now() < tok.exp - 60000) return tok.v;
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64(JSON.stringify({ iss: SA.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = crypto.createSign('RSA-SHA256').update(head + '.' + claim).sign(SA.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=' + head + '.' + claim + '.' + sig });
  const j = await r.json();
  if (!j.access_token) throw new Error('token');
  tok = { v: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return tok.v;
}
async function api(path, method, body) {
  const r = await fetch(DB + path, { method: method || 'GET', headers: { Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error('fs ' + r.status); e.status = r.status; throw e; }
  return j;
}
const str = (f) => (f && f.stringValue) || '';
async function uidOf(idToken) {
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + cfg.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
  const j = await r.json();
  return j.users && j.users[0] ? j.users[0].localId : null;
}
const colOf = (k) => (k === 'group' ? 'groups' : 'chats');
async function schedule({ idToken, chatId, kind, text, at }) {
  const uid = await uidOf(idToken);
  if (!uid) return { code: 401 };
  text = String(text || '').trim();
  at = Number(at);
  if (!text || text.length > 2000 || containsProfanity(text)) return { code: 400, error: 'text' };
  if (!(at > Date.now() + 10000) || at > Date.now() + 30 * 86400000) return { code: 400, error: 'time' };
  if (!/^[A-Za-z0-9_-]{3,200}$/.test(String(chatId))) return { code: 400 };
  const k = kind === 'group' ? 'group' : 'chat';
  const chat = await api(`/${colOf(k)}/${chatId}`);
  const list = (chat.fields[k === 'group' ? 'members' : 'participants'].arrayValue.values || []).map((v) => v.stringValue);
  if (!list.includes(uid)) return { code: 403 };
  if (k === 'chat' && str(chat.fields.status) && str(chat.fields.status) !== 'active') return { code: 400, error: 'inactive' };
  const user = await api(`/users/${uid}`);
  const d = await api('/scheduled', 'POST', { fields: { uid: { stringValue: uid }, name: { stringValue: str(user.fields.name) }, chatId: { stringValue: chatId }, kind: { stringValue: k }, text: { stringValue: text }, at: { integerValue: String(Math.floor(at)) } } });
  return { code: 200, id: d.name.split('/').pop() };
}
async function cancel({ idToken, id }) {
  const uid = await uidOf(idToken);
  if (!uid || !/^[A-Za-z0-9]{5,40}$/.test(String(id))) return { code: 401 };
  try { const d = await api('/scheduled/' + id); if (str(d.fields.uid) !== uid) return { code: 403 }; await api('/scheduled/' + id, 'DELETE'); } catch (e) { /* already sent */ }
  return { code: 200 };
}
let running = false;
async function tick() {
  if (!SA || running) return; running = true;
  try {
    const q = await api(':runQuery', 'POST', { structuredQuery: { from: [{ collectionId: 'scheduled' }], where: { fieldFilter: { field: { fieldPath: 'at' }, op: 'LESS_THAN_OR_EQUAL', value: { integerValue: String(Date.now()) } } }, limit: 20 } });
    for (const row of q) {
      if (!row.document) continue;
      const d = row.document, f = d.fields, id = d.name.split('/').pop(), now = new Date().toISOString();
      try {
        await api('/scheduled/' + id, 'DELETE'); // claim first so a second run can't double-send
        const base = `/${colOf(str(f.kind))}/${str(f.chatId)}`;
        await api(base + '/messages', 'POST', { fields: { from: f.uid, name: f.name, text: f.text, createdAt: { timestampValue: now } } });
        await api(base + '?updateMask.fieldPaths=last&updateMask.fieldPaths=updatedAt', 'PATCH', { fields: { last: { stringValue: str(f.text).slice(0, 60) }, updatedAt: { timestampValue: now } } });
      } catch (e) { console.log('scheduled send failed', e.message); }
    }
  } catch (e) { console.log('scheduler tick', e.message); }
  running = false;
}
if (SA) setInterval(tick, 20000);
module.exports = { enabled, schedule, cancel };
