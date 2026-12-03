// Big-file courier: private, expiring links, no Firestore, no rules change.
// Files live on the instance disk (ephemeral on Render free): they survive until the service restarts.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const cfg = require('../src/firebaseConfig.json');
const DIR = process.env.FILES_DIR || '/tmp/sgfiles';
const MAX_BYTES = Number(process.env.FILES_MAX_BYTES || 150 * 1024 * 1024);
const MAX_TOTAL = Number(process.env.FILES_MAX_TOTAL || 500 * 1024 * 1024);
const TTL_MS = Number(process.env.FILES_TTL_HOURS || 48) * 3600 * 1000;
let meta = {};
function load() { try { fs.mkdirSync(DIR, { recursive: true }); const f = path.join(DIR, 'meta.json'); if (fs.existsSync(f)) meta = JSON.parse(fs.readFileSync(f, 'utf8')) || {}; } catch (e) { meta = {}; } }
function save() { try { fs.writeFileSync(path.join(DIR, 'meta.json'), JSON.stringify(meta)); } catch (e) { /* ignore */ } }
load();
function gc() {
  const now = Date.now(); let changed = false;
  Object.keys(meta).forEach((id) => {
    const m = meta[id];
    if (!m || m.exp < now) { delete meta[id]; changed = true; try { fs.unlinkSync(path.join(DIR, id)); } catch (e) { /* gone */ } }
  });
  if (changed) save();
}
const used = () => Object.keys(meta).reduce((a, id) => a + (meta[id].size || 0), 0);
async function uidOf(idToken) {
  if (!idToken) return null;
  try {
    const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + cfg.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken }) });
    const j = await r.json();
    return j.users && j.users[0] ? j.users[0].localId : null;
  } catch (e) { return null; }
}
const safeName = (n) => String(n || 'file').replace(/[^\w.\- ()]/g, '_').slice(0, 90);
function status() { gc(); return { enabled: true, max: MAX_BYTES, ttlHours: Math.round(TTL_MS / 3600000), used: used() }; }
async function upload(req, res) {
  gc();
  const uid = await uidOf(req.headers['x-idtoken']);
  if (!uid) { res.statusCode = 401; return res.end('{"error":"auth"}'); }
  if (used() >= MAX_TOTAL) { res.statusCode = 507; return res.end('{"error":"full"}'); }
  const name = safeName(decodeURIComponent(req.headers['x-name'] || 'file'));
  const mime = String(req.headers['content-type'] || 'application/octet-stream').slice(0, 100);
  const id = crypto.randomBytes(12).toString('hex');
  const tmp = path.join(DIR, id + '.part');
  const out = fs.createWriteStream(tmp);
  let size = 0, dead = false;
  const fail = (code, msg) => { if (dead) return; dead = true; try { out.destroy(); } catch (e) {} try { fs.unlinkSync(tmp); } catch (e) {} res.statusCode = code; res.end('{"error":"' + msg + '"}'); };
  req.on('data', (c) => { size += c.length; if (size > MAX_BYTES) { req.destroy(); fail(413, 'too_big'); } });
  req.on('aborted', () => fail(400, 'aborted'));
  req.on('error', () => fail(400, 'aborted'));
  out.on('error', () => fail(500, 'disk'));
  req.pipe(out);
  out.on('finish', () => {
    if (dead) return;
    if (!size) return fail(400, 'empty');
    try { fs.renameSync(tmp, path.join(DIR, id)); } catch (e) { return fail(500, 'disk'); }
    const token = crypto.randomBytes(18).toString('hex');
    const exp = Date.now() + TTL_MS;
    meta[id] = { name, size, mime, exp, token, owner: uid };
    save();
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ id, token, name, size, exp, path: '/api/file/d/' + id + '?t=' + token }));
  });
}
function download(req, res, id, token) {
  gc();
  const m = meta[id];
  if (!m || m.token !== token || m.exp < Date.now()) { res.statusCode = 404; res.setHeader('Content-Type', 'text/plain'); return res.end('This link expired or was never there.'); }
  const file = path.join(DIR, id);
  let stat; try { stat = fs.statSync(file); } catch (e) { res.statusCode = 404; return res.end('gone'); }
  res.setHeader('Content-Type', m.mime || 'application/octet-stream');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Cache-Control', 'private, max-age=0, no-store');
  res.setHeader('Content-Disposition', 'attachment; filename="' + m.name.replace(/"/g, '') + '"');
  const range = req.headers.range;
  if (range) {
    const m2 = /bytes=(\d*)-(\d*)/.exec(range);
    let start = m2 && m2[1] ? parseInt(m2[1], 10) : 0;
    let end = m2 && m2[2] ? parseInt(m2[2], 10) : stat.size - 1;
    if (isNaN(start) || start < 0) start = 0;
    if (isNaN(end) || end >= stat.size) end = stat.size - 1;
    if (start > end) { res.statusCode = 416; return res.end(); }
    res.statusCode = 206;
    res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + stat.size);
    res.setHeader('Content-Length', end - start + 1);
    return fs.createReadStream(file, { start, end }).pipe(res);
  }
  res.setHeader('Content-Length', stat.size);
  fs.createReadStream(file).pipe(res);
}
module.exports = { status, upload, download, MAX_BYTES };
