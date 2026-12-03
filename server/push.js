// Closed-app push: polls Firestore for new messages and sends FCM pushes. No dependencies.
// Needs env FIREBASE_SA (service account JSON). Tokens live in the server-only collection pushTokens/{uid}
// (the admin key bypasses rules, so no rules change is needed). Progress is kept in pushState/main.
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
  const claim = b64(JSON.stringify({ iss: SA.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = crypto.createSign('RSA-SHA256').update(head + '.' + claim).sign(SA.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + head + '.' + claim + '.' + sig });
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
const arr = (f) => ((f && f.arrayValue && f.arrayValue.values) || []).map((v) => v.stringValue).filter(Boolean);
async function uidOf(idToken) {
  const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + cfg.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
  const j = await r.json();
  return j.users && j.users[0] ? j.users[0].localId : null;
}
// ---- token registry
async function register({ idToken, token: t, platform }) {
  const uid = await uidOf(idToken);
  if (!uid) return { code: 401 };
  t = String(t || '');
  if (t.length < 20 || t.length > 4096) return { code: 400 };
  const plat = platform === 'android' ? 'android' : 'web';
  let list = [];
  try { const d = await api('/pushTokens/' + uid); list = arr(d.fields && d.fields.tokens).map((x) => x); } catch (e) { if (e.status !== 404) throw e; }
  const entry = plat + ':' + t;
  list = list.filter((x) => x !== entry && x.split(':').slice(1).join(':') !== t);
  list.push(entry);
  list = list.slice(-8);
  await api('/pushTokens/' + uid, 'PATCH', { fields: { tokens: { arrayValue: { values: list.map((x) => ({ stringValue: x })) } }, updatedAt: { timestampValue: new Date().toISOString() } } });
  return { code: 200 };
}
async function sendOne(entry, title, body, data) {
  const i = entry.indexOf(':'); const plat = entry.slice(0, i), t = entry.slice(i + 1);
  const message = { token: t, notification: { title, body }, data };
  if (plat === 'android') message.android = { priority: 'HIGH', notification: { channel_id: 'messages', sound: 'default' } };
  else message.webpush = { headers: { Urgency: 'high' }, fcm_options: { link: '/' } };
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${PID}/messages:send`, { method: 'POST', headers: { Authorization: 'Bearer ' + (await token()), 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) });
  if (r.ok) return 'ok';
  const j = await r.json().catch(() => ({}));
  const st = j.error && j.error.status;
  if (st === 'NOT_FOUND' || st === 'UNREGISTERED' || st === 'INVALID_ARGUMENT') return 'dead';
  console.log('push send failed', r.status, st);
  return 'err';
}
async function notifyUser(uid, title, body, data) {
  let d; try { d = await api('/pushTokens/' + uid); } catch (e) { return; }
  const list = arr(d.fields && d.fields.tokens);
  const keep = [];
  for (const e of list) { const s = await sendOne(e, title, body, data); if (s !== 'dead') keep.push(e); }
  if (keep.length !== list.length) { try { await api('/pushTokens/' + uid, 'PATCH', { fields: { tokens: { arrayValue: { values: keep.map((x) => ({ stringValue: x })) } }, updatedAt: { timestampValue: new Date().toISOString() } } }); } catch (e) { /* ignore */ } }
}
// ---- message watcher (polling; the free server cannot hold a realtime listener reliably)
let last = '';
const SEEN = new Set();
const KINDS = { image: '📷 Photo', audio: '🎤 Voice message', file: '📄 File', video: '🎬 Video' };
async function pass() {
  const since = last;
  const now = new Date().toISOString();
  for (const col of ['chats', 'groups']) {
    const rows = await api(':runQuery', 'POST', { structuredQuery: { from: [{ collectionId: col }], where: { fieldFilter: { field: { fieldPath: 'updatedAt' }, op: 'GREATER_THAN', value: { timestampValue: since } } }, limit: 50 } });
    for (const row of rows) {
      if (!row.document) continue;
      const chat = row.document, chatId = chat.name.split('/').pop();
      const m = await api(`/${col}/${chatId}:runQuery`, 'POST', { structuredQuery: { from: [{ collectionId: 'messages' }], orderBy: [{ field: { fieldPath: 'createdAt' }, direction: 'DESCENDING' }], limit: 1 } });
      const doc = m.find((x) => x.document); if (!doc) continue;
      const f = doc.document.fields || {};
      const at = (f.createdAt && f.createdAt.timestampValue) || '';
      if (!at || Date.parse(at) <= Date.parse(since) - 6000) continue;
      const mid = doc.document.name; if (SEEN.has(mid)) continue; SEEN.add(mid); if (SEEN.size > 500) SEEN.delete(SEEN.values().next().value);
      const from = str(f.from); if (!from || f.deleted) continue;
      const kind = str(f.kind);
      let body = KINDS[kind] || str(f.text).slice(0, 120);
      if (!KINDS[kind] && containsProfanity(body)) body = 'New message';
      if (!body) body = 'New message';
      const isGroup = col === 'groups';
      const title = isGroup ? str(chat.fields.name) + ' · ' + str(f.name) : str(f.name) || 'New message';
      const to = (isGroup ? arr(chat.fields.members) : arr(chat.fields.participants)).filter((u) => u !== from);
      for (const u of to) await notifyUser(u, title, body, { chatId, kind: isGroup ? 'group' : 'chat' });
    }
  }
  last = new Date(Date.parse(now)).toISOString();
  try { await api('/pushState/main', 'PATCH', { fields: { ts: { timestampValue: last } } }); } catch (e) { /* ignore */ }
}
let running = false;
async function tick() {
  if (!SA || running) return; running = true;
  try { await pass(); } catch (e) { console.log('push pass failed', e.message); } finally { running = false; }
}
async function start() {
  if (!SA) return console.log('push: disabled (no FIREBASE_SA)');
  try { const d = await api('/pushState/main'); last = (d.fields && d.fields.ts && d.fields.ts.timestampValue) || ''; } catch (e) { /* first run */ }
  if (!last) last = new Date().toISOString(); // first run: only messages from now on
  console.log('push: watching from', last);
  setInterval(tick, 8000);
}
module.exports = { enabled, register, start };
