// Serves the web build (dist/) with no dependencies. Run: npm run start:web  ->  http://localhost:8080
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'dist');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.map': 'application/json' };
http.createServer((req, res) => {
  const pn = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // "/" serves the design concept; the real Firebase app stays at "/app"
  if (pn === '/' || pn === '/index.html') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', 'no-cache');
    return fs.createReadStream(path.join(__dirname, 'concept.html')).on('error', () => { res.statusCode = 500; res.end('missing concept.html'); }).pipe(res);
  }
  let f = path.join(root, pn === '/app' ? '/index.html' : pn);
  if (!f.startsWith(root)) { res.statusCode = 403; return res.end(); }
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, 'index.html');
  res.setHeader('Content-Type', types[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).on('error', () => { res.statusCode = 500; res.end('Run npm run build:web first'); }).pipe(res);
}).listen(process.env.PORT || 8080, () => console.log('web on http://localhost:' + (process.env.PORT || 8080)));
