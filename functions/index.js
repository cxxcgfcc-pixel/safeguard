// Server side for SafeGuard: sends real push notifications (works when the app is closed).
// Deploy:  cd functions && npm install && firebase deploy --only functions   (needs the Blaze plan)
const { onDocumentCreated, onDocumentWritten } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const admin = require('firebase-admin');
admin.initializeApp();
const db = admin.firestore();
const TZ = 'Africa/Cairo'; // time zone for the weekly report: change if needed

async function tokensOf(uids) {
  const out = [];
  await Promise.all([...new Set(uids.filter(Boolean))].map(async (u) => {
    const d = await db.doc('tokens/' + u).get();
    if (d.exists && d.data().token) out.push(d.data().token);
  }));
  return out;
}
async function push(uids, title, body, data) {
  const tokens = await tokensOf(uids);
  if (!tokens.length) return;
  const msgs = tokens.map((to) => ({ to, title, body, data: data || {}, sound: 'default', channelId: 'messages', priority: 'high' }));
  try {
    await fetch('https://exp.host/--/api/v2/push/send', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(msgs) });
  } catch (e) { console.error('push failed', e); }
}
const preview = (m) => (m.kind === 'image' ? '📷 Photo' : m.kind === 'file' ? '📄 ' + (m.fileName || 'File') : String(m.text || '').slice(0, 120));

// new chat message -> the other person
exports.onChatMessage = onDocumentCreated('chats/{chatId}/messages/{mid}', async (ev) => {
  const m = ev.data.data();
  const chat = await db.doc('chats/' + ev.params.chatId).get();
  if (!chat.exists || chat.data().status !== 'active') return;
  const to = chat.data().participants.filter((u) => u !== m.from);
  await push(to, m.name || 'New message', preview(m), { chatId: ev.params.chatId });
});

// new group message -> all other members
exports.onGroupMessage = onDocumentCreated('groups/{gid}/messages/{mid}', async (ev) => {
  const m = ev.data.data();
  const g = await db.doc('groups/' + ev.params.gid).get();
  if (!g.exists) return;
  await push(g.data().members.filter((u) => u !== m.from), g.data().name, (m.name || '') + ': ' + preview(m), { chatId: ev.params.gid });
});

// friend request
exports.onFriendRequest = onDocumentCreated('chats/{chatId}', async (ev) => {
  const c = ev.data.data();
  if (c.status !== 'pending') return;
  const to = c.participants.filter((u) => u !== c.requester);
  await push(to, (c.names && c.names[c.requester]) || 'SafeGuard', 'sent you a friend request', { chatId: ev.params.chatId });
});

// protection turned off on a child's phone -> parent
exports.onDeviceChange = onDocumentWritten('devices/{uid}', async (ev) => {
  const a = ev.data.after.exists ? ev.data.after.data() : null;
  const b = ev.data.before.exists ? ev.data.before.data() : null;
  if (!a || !a.parentUid) return;
  const name = a.name || 'Your child';
  if (a.svc === false && (!b || b.svc !== false)) await push([a.parentUid], 'SafeGuard protection is off', name + ': the screen monitor was turned off.', {});
  if (a.admin === false && b && b.admin === true) await push([a.parentUid], 'SafeGuard protection is off', name + ': uninstall protection was turned off.', {});
});

// phone silent for 4+ hours (app closed, stopped or phone off) -> parent
exports.staleDevices = onSchedule({ schedule: 'every 30 minutes' }, async () => {
  const cutoff = admin.firestore.Timestamp.fromMillis(Date.now() - 4 * 3600 * 1000);
  const snap = await db.collection('devices').where('lastSeen', '<', cutoff).get();
  for (const d of snap.docs) {
    const x = d.data();
    if (!x.parentUid) continue;
    if (x.staleAlertedAt && x.staleAlertedAt.toMillis() > x.lastSeen.toMillis()) continue;
    await push([x.parentUid], 'No news from your child’s phone', (x.name || 'Your child') + ': SafeGuard has not reported for 4 hours. It may be switched off or stopped.', {});
    await d.ref.update({ staleAlertedAt: admin.firestore.FieldValue.serverTimestamp() });
  }
});

// weekly report -> parent (Sunday evening)
exports.weeklyReport = onSchedule({ schedule: 'every sunday 18:00', timeZone: TZ }, async () => {
  const devs = await db.collection('devices').get();
  for (const d of devs.docs) {
    const x = d.data();
    if (!x.parentUid) continue;
    const days = await db.collection('reports/' + d.id + '/days').orderBy('day', 'desc').limit(7).get();
    if (days.empty) continue;
    let used = 0; let blocked = 0; const agg = {};
    days.docs.forEach((r) => { const v = r.data(); used += v.used || 0; blocked += v.blocked || 0; (v.top || []).forEach((t) => { agg[t.l] = (agg[t.l] || 0) + t.s; }); });
    const top = Object.entries(agg).sort((p, q) => q[1] - p[1]).slice(0, 3).map(([n]) => n).join(', ');
    const avg = Math.round(used / days.size / 60);
    await push([x.parentUid], 'Weekly report: ' + (x.name || 'your child'), 'Average ' + Math.floor(avg / 60) + 'h ' + (avg % 60) + 'm a day. ' + blocked + ' pages blocked.' + (top ? ' Most used: ' + top + '.' : ''), {});
  }
});
