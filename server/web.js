// Serves the web build (dist/) with no dependencies. Run: npm run start:web  ->  http://localhost:8080
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.map': 'application/json' };
// iOS DNS profile (DNS over TLS, CleanBrowsing Family filter: blocks adult, proxy/VPN and mixed-content sites). Unsigned; the user installs it in Settings.
const MOBILECONFIG = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>PayloadContent</key><array><dict>
<key>DNSSettings</key><dict><key>DNSProtocol</key><string>TLS</string><key>ServerName</key><string>family-filter-dns.cleanbrowsing.org</string></dict>
<key>PayloadDescription</key><string>Blocks adult sites on this device (CleanBrowsing Family filter)</string>
<key>PayloadDisplayName</key><string>SafeGuard DNS filter</string>
<key>PayloadIdentifier</key><string>app.safeguard.dns.managed.1</string>
<key>PayloadType</key><string>com.apple.dnsSettings.managed</string>
<key>PayloadUUID</key><string>7B3C1A52-5E0D-4B6B-9C1E-2A7D5F0E8A11</string>
<key>PayloadVersion</key><integer>1</integer>
</dict></array>
<key>PayloadDescription</key><string>SafeGuard family DNS filter</string>
<key>PayloadDisplayName</key><string>SafeGuard DNS filter</string>
<key>PayloadIdentifier</key><string>app.safeguard.dns</string>
<key>PayloadRemovalDisallowed</key><false/>
<key>PayloadType</key><string>Configuration</string>
<key>PayloadUUID</key><string>C4D2E9A8-1F37-4A55-8B6E-93D0A7B21C40</string>
<key>PayloadVersion</key><integer>1</integer>
</dict></plist>`;
const cfg = require('../src/firebaseConfig.json');
const sched = require('./scheduler');
const ai = require('./ai');
const files = require('./files');
const push = require('./push'); push.start();
// Reads a JSON body. `limit` is in characters; over the limit we stop buffering and
// answer 413 instead of killing the socket (a killed socket shows up as an empty 502).
const readJson = (req, limit) => new Promise((ok) => {
  const max = limit || 20000;
  let b = '', big = false;
  req.on('data', (c) => { if (big) return; b += c; if (b.length > max) { big = true; b = ''; } });
  req.on('error', () => ok({ __too_big: big }));
  req.on('end', () => { if (big) return ok({ __too_big: true }); try { ok(JSON.parse(b)); } catch (e) { ok({}); } });
});
const BIG_BODY = 6000000;
let healthCache = null;
http.createServer(async (req, res) => {
  const pn = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (pn === '/health') { res.setHeader('Content-Type', 'text/plain'); res.setHeader('Cache-Control', 'no-store'); return res.end('ok'); }
  if (pn === '/api/push/register') {
    res.setHeader('Content-Type', 'application/json');
    if (req.method !== 'POST' || !push.enabled()) { res.statusCode = 503; return res.end('{"error":"unavailable"}'); }
    try { const body = await readJson(req); const r = await push.register(body); res.statusCode = r.code; return res.end(JSON.stringify(r)); }
    catch (e) { res.statusCode = 500; return res.end('{"error":"server"}'); }
  }
  if (pn === '/api/file/status') { res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); return res.end(JSON.stringify(files.status())); }
  if (pn === '/api/file/up') {
    if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"method"}'); }
    return files.upload(req, res).catch(() => { res.statusCode = 500; res.end('{"error":"server"}'); });
  }
  if (pn.indexOf('/api/file/d/') === 0) {
    const id = pn.slice('/api/file/d/'.length);
    const u = new URL(req.url, 'http://x');
    return files.download(req, res, id, u.searchParams.get('t') || '');
  }
  // Deep health: one small real AI call plus a Firestore reachability check, so a dead key,
  // a retired model or a Firestore outage shows up here instead of on a child's screen.
  // Public on purpose (no secrets in the reply) and cached for 60 s so it cannot be hammered.
  if (pn === '/api/health/deep') {
    // Plain text on purpose: easy for a person, a curl or a crawler to read.
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    const now = Date.now();
    if (healthCache && now - healthCache.at < 60000) { res.statusCode = healthCache.code; return res.end(healthCache.text); }
    const body = { ok: false, at: new Date(now).toISOString(), commit: String(process.env.RENDER_GIT_COMMIT || '').slice(0, 7), up: Math.round(process.uptime()) };
    const t0 = Date.now();
    try {
      const r = await ai.selfTest();
      body.ai = { ok: !!r.ok, degraded: !r.ok && !!r.transient, model: r.model || null, ms: Date.now() - t0, detail: r.ok ? '' : String((r.err && (r.err.detail || r.err.up)) || 'fail').slice(0, 160) };
    } catch (e) { body.ai = { ok: false, ms: Date.now() - t0, detail: 'threw' }; }
    const t1 = Date.now();
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch('https://firestore.googleapis.com/v1/projects/' + cfg.projectId + '/databases/(default)/documents?pageSize=1&key=' + cfg.apiKey, { signal: ctl.signal });
      clearTimeout(to);
      body.firestore = { ok: r.status < 500, status: r.status, ms: Date.now() - t1 };
    } catch (e) { body.firestore = { ok: false, ms: Date.now() - t1, detail: 'net' }; }
    // An upstream "high demand" answer is not a broken app: the key and the model are fine.
    body.ok = !!(body.firestore && body.firestore.ok && body.ai && (body.ai.ok || body.ai.degraded));
    const text = [
      (body.ok ? 'ok' : 'BROKEN') + ' at ' + body.at + ' commit ' + (body.commit || '?') + ' up ' + body.up + 's',
      'ai ' + (body.ai.ok ? 'ok' : body.ai.degraded ? 'degraded (upstream busy, key and model fine)' : 'FAIL') + ' model=' + (body.ai.model || '?') + ' ' + body.ai.ms + 'ms ' + (body.ai.detail || ''),
      'firestore ' + (body.firestore.ok ? 'ok' : 'FAIL') + ' status=' + (body.firestore.status || '?') + ' ' + body.firestore.ms + 'ms ' + (body.firestore.detail || ''),
    ].join('\n') + '\n';
    healthCache = { at: now, code: body.ok ? 200 : 503, text };
    res.statusCode = healthCache.code;
    return res.end(text);
  }
  if (pn === '/api/ai/status') { res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); return res.end(JSON.stringify({ enabled: ai.enabled(), cap: ai.cap().cap, model: ai.model(), models: ai.models(), images: ai.imagesOn(), code: ai.code() })); }
  if (pn === '/api/ai/link') {
    res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"method"}'); }
    try { const body = await readJson(req); const r = await ai.link(body); res.statusCode = r.code; return res.end(JSON.stringify(r.body)); }
    catch (e) { res.statusCode = 500; return res.end('{"error":"server"}'); }
  }
  if (pn === '/api/ai/image') {
    res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"method"}'); }
    try { const body = await readJson(req, BIG_BODY); if (body.__too_big) { res.statusCode = 413; return res.end('{"error":"too_big"}'); } const r = await ai.image(body); res.statusCode = r.code; return res.end(JSON.stringify(r.body)); }
    catch (e) { res.statusCode = 500; return res.end('{"error":"server"}'); }
  }
  if (pn === '/api/ai/bench') {
    res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"method"}'); }
    try { const body = await readJson(req); const r = await ai.bench(body); res.statusCode = r.code; return res.end(JSON.stringify(r.body)); }
    catch (e) { res.statusCode = 500; return res.end('{"error":"server"}'); }
  }
  if (pn === '/api/ai/providers') {
    res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store');
    if (!ai.enabled()) { res.statusCode = 503; return res.end('{"error":"ai_off"}'); }
    const r = await ai.list(); res.statusCode = r.code; return res.end(JSON.stringify(r.body));
  }
  if (pn === '/api/ai/chat') {
    res.setHeader('Content-Type', 'application/json');
    if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"method"}'); }
    try { const body = await readJson(req, BIG_BODY); if (body.__too_big) { res.statusCode = 413; return res.end('{"error":"too_big"}'); } const r = await ai.chat(body); res.statusCode = r.code; return res.end(JSON.stringify(r.body)); }
    catch (e) { res.statusCode = 500; return res.end('{"error":"server"}'); }
  }
  if (pn === '/api/ai/design') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"method"}'); }
    try { const body = await readJson(req); const r = await ai.design(body); res.statusCode = r.code; return res.end(JSON.stringify(r.body)); }
    catch (e) { res.statusCode = 500; return res.end('{"error":"server"}'); }
  }
  if (pn === '/api/ai/meme') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"method"}'); }
    try { const body = await readJson(req); const r = await ai.meme(body); res.statusCode = r.code; return res.end(JSON.stringify(r.body)); }
    catch (e) { res.statusCode = 500; return res.end('{"error":"server"}'); }
  }
  if (pn === '/api/ai/choices') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    // POST with the signed-in user's token: the owner-only coding entry is offered only to him.
    // A plain GET still answers with the free providers, so older builds keep working.
    let uid = null;
    if (req.method === 'POST') { try { const b = await readJson(req); uid = await ai.uidOf(b && b.idToken); } catch (e) { uid = null; } }
    return res.end(JSON.stringify({ models: ai.providers(uid), default: 'gemini' }));
  }
  if (pn === '/api/ai/stickercheck') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"method"}'); }
    try { const body = await readJson(req); const r = await ai.stickerCheck(body); res.statusCode = r.code; return res.end(JSON.stringify(r.body)); }
    catch (e) { res.statusCode = 500; return res.end('{"error":"server"}'); }
  }
  if (pn === '/api/ai/check') {
    res.setHeader('Content-Type', 'application/json');
    if (req.method !== 'POST') { res.statusCode = 405; return res.end('{"error":"method"}'); }
    try { const body = await readJson(req); const r = await ai.check(body); res.statusCode = r.code; return res.end(JSON.stringify(r.body)); }
    catch (e) { res.statusCode = 500; return res.end('{"error":"server"}'); }
  }
  if (pn.startsWith('/api/schedule')) {
    res.setHeader('Content-Type', 'application/json');
    if (pn === '/api/schedule/status') return res.end(JSON.stringify({ enabled: sched.enabled() }));
    if (req.method !== 'POST' || !sched.enabled()) { res.statusCode = 503; return res.end('{"error":"unavailable"}'); }
    try { const body = await readJson(req); const r = await (pn === '/api/schedule/cancel' ? sched.cancel(body) : sched.schedule(body)); res.statusCode = r.code; return res.end(JSON.stringify(r)); }
    catch (e) { res.statusCode = 500; return res.end('{"error":"server"}'); }
  }
  // real Firebase app at "/", sample-data design concept at "/design"
  if (pn === '/design') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-cache');
    return fs.createReadStream(path.join(__dirname, 'concept.html')).on('error', () => { res.statusCode = 500; res.end('missing concept.html'); }).pipe(res);
  }
  if (pn === '/safeguard-dns.mobileconfig') {
    res.setHeader('Content-Type', 'application/x-apple-aspen-config'); res.setHeader('Content-Disposition', 'attachment; filename="SafeGuard-DNS.mobileconfig"'); res.setHeader('Cache-Control', 'no-cache');
    return res.end(MOBILECONFIG);
  }
  let f = path.join(root, pn);
  if (!f.startsWith(root)) { res.statusCode = 403; return res.end(); }
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, 'index.html');
  res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream');
  // The bundle name carries a content hash, so it never changes for a given URL: cache it for a
  // year and never revalidate. index.html and the service worker must revalidate so a deploy is
  // picked up on the next open. Everything else gets a day.
  const rel = path.relative(root, f).split(path.sep).join('/');
  if (rel.indexOf('_expo/') === 0) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  else if (rel === 'index.html' || rel === 'sw.js') res.setHeader('Cache-Control', 'no-cache');
  else res.setHeader('Cache-Control', 'public, max-age=86400');
  fs.createReadStream(f).on('error', () => { res.statusCode = 500; res.end('Run npm run build:web first'); }).pipe(res);
}).listen(process.env.PORT || 8080, () => console.log('web on http://localhost:' + (process.env.PORT || 8080)));
