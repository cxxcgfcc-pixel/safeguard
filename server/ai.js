// "Is this safe?" AI check. Server-side only: the key never reaches the phone.
// Needs env GEMINI_API_KEY (free key from Google AI Studio). Without it the feature reports itself off.
const cfg = require('../src/firebaseConfig.json');
// Render sometimes ends up with the variable saved under a shortened name; accept both.
const KEY = process.env.GEMINI_API_KEY || process.env.GEMINI_API || '';
// Model names change: Google retires them. Try the configured one first, then fall back.
const MODELS = (process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : []).concat(['gemini-4-hydrogen', 'gemini-3.8-flash']);
let active = MODELS[0]; // the model that last answered
const DAILY_CAP = Number(process.env.AI_DAILY_CAP || 300); // hard cost ceiling per day per instance
let day = '', used = 0;
const enabled = () => !!KEY;
function underCap() {
  const d = new Date().toISOString().slice(0, 10);
  if (d !== day) { day = d; used = 0; }
  return used < DAILY_CAP;
}
// One generateContent call with model fallback. Retired/unknown model -> try the next name.
async function gen(payload) {
  const order = [active].concat(MODELS.filter((m) => m !== active));
  let last = null;
  for (const m of order) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent?key=' + KEY, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { if (m !== active) console.log('ai model switched to ' + m); active = m; return { ok: true, j, model: m }; }
      const msg = (j.error && j.error.message) || '';
      console.log('ai upstream ' + m + ' ' + r.status + ' ' + msg.slice(0, 300));
      last = { up: r.status, detail: msg.slice(0, 300), model: m };
      // Try the next model when this one is retired, busy, rate-limited or erroring.
      const retriable = r.status === 404 || r.status === 429 || r.status >= 500 || /no longer available|is not found|not supported|high demand|overloaded|try again/i.test(msg);
      if (!retriable) return { ok: false, err: last };
    } catch (e) { last = { up: 0, detail: String((e && e.message) || 'net').slice(0, 200), model: m }; }
  }
  return { ok: false, err: last };
}
// Which models this key can actually see (diagnostics; names only, never the key).
async function list() {
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=' + KEY);
    const j = await r.json();
    const names = ((j.models) || []).map((m) => String(m.name || '').replace('models/', '')).filter((n) => n.indexOf('gemini') === 0);
    return { code: 200, body: { active, configured: MODELS, count: names.length, models: names.slice(0, 120) } };
  } catch (e) { return { code: 502, body: { error: 'upstream' } }; }
}
async function uidOf(idToken) {
  if (!idToken) return null;
  try {
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + cfg.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
    const j = await r.json();
    return j.users && j.users[0] ? j.users[0].localId : null;
  } catch (e) { return null; }
}
const SYSTEM = [
  'You help a family use a parent-child safety chat app. The user sends you one message or link that a child received.',
  'Answer in the language of the message: Egyptian colloquial Arabic if it is Arabic, otherwise English. Keep it under 90 words, plain and calm, no lectures.',
  'Reply ONLY with JSON: {"risk":"safe|warn|danger","answer":"..."} .',
  'risk danger = scam, phishing, stranger asking to meet or send photos, threats or blackmail. warn = rude, pressure, money request, unknown link. safe = ordinary chat.',
  'In answer: say what it is in one line, then the one thing to do. If it is danger, tell them to show a parent now.',
].join(' ');
async function check({ idToken, text }) {
  const uid = await uidOf(idToken);
  if (!uid) return { code: 401, body: { error: 'auth' } };
  if (!enabled()) return { code: 503, body: { error: 'ai_off' } };
  const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 1200);
  if (t.length < 2) return { code: 400, body: { error: 'empty' } };
  if (!underCap()) return { code: 429, body: { error: 'limit' } };
  used++;
  try {
    const res = await gen({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: t }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 300, responseMimeType: 'application/json' },
    });
    if (!res.ok) return { code: 502, body: { error: 'upstream', up: (res.err || {}).up, detail: (res.err || {}).detail, model: (res.err || {}).model } };
    const j = res.j;
    const raw = (((j.candidates || [])[0] || {}).content || {}).parts;
    const out = raw && raw[0] ? String(raw[0].text || '') : '';
    let risk = 'warn', answer = out.trim();
    try { const p = JSON.parse(out); if (p && p.answer) { answer = String(p.answer).slice(0, 600); if (['safe', 'warn', 'danger'].indexOf(p.risk) > -1) risk = p.risk; } } catch (e) { answer = answer.slice(0, 600); }
    if (!answer) return { code: 502, body: { error: 'empty_answer' } };
    return { code: 200, body: { risk, answer } };
  } catch (e) { return { code: 502, body: { error: 'upstream' } }; }
}
// Multi-turn chat for the in-app AI conversation. Text only: the app unpacks zips and sends the files inside as text.
const MAX_FILES = 10, MAX_FILE_CHARS = 120000, MAX_TOTAL_CHARS = 300000;
const CHAT_SYSTEM = [
  'You are SafeGuard AI, the assistant built into a family safety chat app used by an Egyptian parent and child.',
  'You are strongest at code: you read and write complete files, debug, and explain briefly.',
  'Reply in the language the user writes in: Egyptian colloquial Arabic for Arabic, otherwise English.',
  'Keep answers tight unless the user asks for a full file. When you return code, give complete runnable files with their names.',
  'You are a family-safety assistant too: if a message looks like a scam or a stranger danger, say so plainly and say to tell a parent.',
].join(' ');
async function chat({ idToken, messages, files }) {
  const uid = await uidOf(idToken);
  if (!uid) return { code: 401, body: { error: 'auth' } };
  if (!enabled()) return { code: 503, body: { error: 'ai_off' } };
  const list = Array.isArray(messages) ? messages.slice(-20) : [];
  if (!list.length) return { code: 400, body: { error: 'empty' } };
  const fl = (Array.isArray(files) ? files : []).slice(0, MAX_FILES).map((f) => ({ name: String((f && f.name) || 'file').slice(0, 120), text: String((f && f.text) || '').slice(0, MAX_FILE_CHARS) }));
  let total = 0;
  const parts = list.map((m) => { const t = String((m && m.text) || '').slice(0, 8000); total += t.length; return { role: m && m.role === 'model' ? 'model' : 'user', parts: [{ text: t }] }; });
  if (fl.length) {
    const body = fl.map((f) => '--- FILE: ' + f.name + ' ---\n' + f.text).join('\n\n').slice(0, MAX_TOTAL_CHARS);
    total += body.length;
    if (total > MAX_TOTAL_CHARS) return { code: 413, body: { error: 'too_big' } };
    parts[parts.length - 1].parts.push({ text: 'Attached files from the user:\n' + body });
  } else if (total > MAX_TOTAL_CHARS) return { code: 413, body: { error: 'too_big' } };
  if (!underCap()) return { code: 429, body: { error: 'limit' } };
  used++;
  try {
    const res = await gen({ systemInstruction: { parts: [{ text: CHAT_SYSTEM }] }, contents: parts, generationConfig: { temperature: 0.3, maxOutputTokens: 2048 } });
    if (!res.ok) return { code: 502, body: { error: 'upstream', up: (res.err || {}).up, detail: (res.err || {}).detail, model: (res.err || {}).model } };
    const j = res.j;
    const ps = (((j.candidates || [])[0] || {}).content || {}).parts;
    const out = ps && ps[0] ? String(ps[0].text || '').trim() : '';
    if (!out) return { code: 502, body: { error: 'empty_answer' } };
    return { code: 200, body: { answer: out.slice(0, 12000) } };
  } catch (e) { return { code: 502, body: { error: 'upstream' } }; }
}
// Latency probe: time one plain call against a named model. Auth required; no key ever leaves the server.
async function bench({ idToken, model, text }) {
  const uid = await uidOf(idToken);
  if (!uid) return { code: 401, body: { error: 'auth' } };
  if (!enabled()) return { code: 503, body: { error: 'ai_off' } };
  const m = String(model || '').replace(/[^a-z0-9.\-]/gi, '').slice(0, 60);
  if (!m) return { code: 400, body: { error: 'model' } };
  const t = String(text || 'Reply with the single word: ok').slice(0, 300);
  const t0 = Date.now();
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent?key=' + KEY, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: t }] }], generationConfig: { temperature: 0, maxOutputTokens: 120 } }),
    });
    const j = await r.json().catch(() => ({}));
    const ms = Date.now() - t0;
    const ps = (((j.candidates || [])[0] || {}).content || {}).parts;
    const out = ps && ps[0] ? String(ps[0].text || '').slice(0, 80) : '';
    const msg = (j.error && j.error.message) || '';
    return { code: 200, body: { model: m, ok: r.ok, up: r.status, ms, chars: out.length, text: out, detail: r.ok ? '' : msg.slice(0, 160) } };
  } catch (e) { return { code: 200, body: { model: m, ok: false, up: 0, ms: Date.now() - t0, detail: String((e && e.message) || 'net').slice(0, 120) } }; }
}
module.exports = { enabled, check, chat, list, bench, model: () => active, models: () => MODELS, cap: () => ({ used, cap: DAILY_CAP }) };

