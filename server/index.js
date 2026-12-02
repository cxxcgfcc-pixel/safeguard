// Tiny chat relay with server-side profanity filter. Run: node server/index.js
const http = require('http');
const crypto = require('crypto');
const { containsProfanity } = require('../src/filters');
// Minimal long-poll HTTP chat (no deps): POST /send {user,text}, GET /messages?since=ID
const messages = [];
const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  const url = new URL(req.url, 'http://x');
  if (req.method === 'GET' && url.pathname === '/messages') {
    const since = Number(url.searchParams.get('since') || 0);
    return res.end(JSON.stringify(messages.filter((m) => m.id > since)));
  }
  if (req.method === 'POST' && url.pathname === '/send') {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      try {
        const { user, text } = JSON.parse(body);
        if (!text || String(text).length > 500) { res.statusCode = 400; return res.end('{"error":"bad"}'); }
        if (containsProfanity(text)) { res.statusCode = 422; return res.end('{"error":"profanity"}'); }
        const m = { id: messages.length + 1, user: String(user || 'anon').slice(0, 20), text: String(text), t: Date.now() };
        messages.push(m);
        res.end(JSON.stringify(m));
      } catch { res.statusCode = 400; res.end('{"error":"json"}'); }
    });
    return;
  }
  res.statusCode = 404; res.end('{}');
});
server.listen(process.env.PORT || 3000, () => console.log('chat server on', process.env.PORT || 3000));
