// "Is this safe?" AI check. Server-side only: the key never reaches the phone.
// Needs env GEMINI_API_KEY (free key from Google AI Studio). Without it the feature reports itself off.
const cfg = require('../src/firebaseConfig.json');
const KEY = process.env.GEMINI_API_KEY || '';
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
const DAILY_CAP = Number(process.env.AI_DAILY_CAP || 300); // hard cost ceiling per day per instance
let day = '', used = 0;
const enabled = () => !!KEY;
function underCap() {
  const d = new Date().toISOString().slice(0, 10);
  if (d !== day) { day = d; used = 0; }
  return used < DAILY_CAP;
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
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':generateContent?key=' + KEY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: t }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 300, responseMimeType: 'application/json' },
      }),
    });
    const j = await r.json();
    if (!r.ok) return { code: 502, body: { error: 'upstream' } };
    const raw = (((j.candidates || [])[0] || {}).content || {}).parts;
    const out = raw && raw[0] ? String(raw[0].text || '') : '';
    let risk = 'warn', answer = out.trim();
    try { const p = JSON.parse(out); if (p && p.answer) { answer = String(p.answer).slice(0, 600); if (['safe', 'warn', 'danger'].indexOf(p.risk) > -1) risk = p.risk; } } catch (e) { answer = answer.slice(0, 600); }
    if (!answer) return { code: 502, body: { error: 'empty_answer' } };
    return { code: 200, body: { risk, answer } };
  } catch (e) { return { code: 502, body: { error: 'upstream' } }; }
}
module.exports = { enabled, check, cap: () => ({ used, cap: DAILY_CAP }) };
