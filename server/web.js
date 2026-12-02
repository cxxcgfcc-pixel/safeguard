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
http.createServer((req, res) => {
  const pn = decodeURIComponent(new URL(req.url, 'http://x').pathname);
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
  fs.createReadStream(f).on('error', () => { res.statusCode = 500; res.end('Run npm run build:web first'); }).pipe(res);
}).listen(process.env.PORT || 8080, () => console.log('web on http://localhost:' + (process.env.PORT || 8080)));
