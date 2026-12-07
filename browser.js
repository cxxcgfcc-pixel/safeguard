// SafeGuard's own browser rules. Everything here runs offline: a bundled domain list, a word
// list, and URL rewriting for the search engines we can force safe. No network needed.

// Known adult sites. Kept short on purpose: the words catch the long tail, this catches the
// names a child would hear at school.
export const BLOCKED_DOMAINS = [
  'pornhub.com', 'xvideos.com', 'xnxx.com', 'xhamster.com', 'redtube.com', 'youporn.com',
  'brazzers.com', 'spankbang.com', 'onlyfans.com', 'chaturbate.com', 'livejasmin.com',
  'bongacams.com', 'stripchat.com', 'cam4.com', 'myfreecams.com', 'jerkmate.com',
  'eporner.com', 'txxx.com', 'hclips.com', 'tube8.com', 'beeg.com', 'drtuber.com',
  'nuvid.com', 'sex.com', 'porn.com', 'pornmd.com', 'motherless.com', 'literotica.com',
  'rule34.xxx', 'e621.net', 'nhentai.net', 'hanime.tv', 'hentaihaven.xxx', 'fakku.net',
  'thumbzilla.com', 'porntrex.com', 'hqporner.com', 'javhd.com', 'javbus.com',
  'adultfriendfinder.com', 'ashleymadison.com', 'seeking.com', 'sugardaddy.com',
  'omegle.com', 'chatroulette.com', 'coomeet.com', 'talkwithstranger.com',
  'fapello.com', 'erome.com', 'thothub.tv', 'simpcity.su', 'coomer.party',
  'xmegadrive.com', 'daftsex.com', 'yespornplease.com', 'hdzog.com', 'sunporno.com',
  'tnaflix.com', 'porndig.com', 'vipporns.com', 'sexvid.xxx', 'yourporn.sexy',
];

// Words that mean "not for a child" wherever they appear in a host or a search box.
export const BLOCKED_WORDS = [
  'porn', 'porno', 'pornografia', 'xxx', 'xnxx', 'sex', 'sexy', 'sexting', 'nude', 'nudes',
  'naked', 'nsfw', 'hentai', 'milf', 'incest', 'rape', 'bestiality', 'zoophilia', 'camgirl',
  'escort', 'erotic', 'erotica', 'fetish', 'bdsm', 'orgy', 'threesome', 'masturbat',
  'blowjob', 'handjob', 'anal', 'creampie', 'cumshot', 'dildo', 'vibrator', 'onlyfans',
  'chaturbate', 'stripchat', 'webcam sex', 'سكس', 'اباحي', 'إباحي', 'عاري', 'عارية',
  'جنس', 'شرموط', 'قحبة', 'نيك',
];

// Engines we can force safe, and the image/video tabs we refuse outright.
const SEARCH = {
  'google.com': { q: 'q', safe: { key: 'safe', val: 'active' }, extra: { key: 'ss', val: '1' }, bad: ['tbm=isch', 'tbm=vid', 'udm=2'] },
  'bing.com': { q: 'q', safe: { key: 'adlt', val: 'strict' }, bad: ['/images/', '/videos/'] },
  'duckduckgo.com': { q: 'q', safe: { key: 'kp', val: '1' }, bad: ['iax=images', 'iax=videos'] },
  'yandex.com': { q: 'text', safe: null, bad: ['/images/', '/video/'] },
  'youtube.com': { q: 'search_query', safe: null, bad: [] },
  'search.yahoo.com': { q: 'p', safe: { key: 'vm', val: 'r' }, bad: ['/images/', '/video/'] },
};

const strip = (h) => String(h || '').toLowerCase().replace(/^www\./, '');

export function isBlockedHost(host) {
  const h = strip(host);
  if (!h) return false;
  for (const d of BLOCKED_DOMAINS) if (h === d || h.endsWith('.' + d)) return d;
  const words = h.replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ').split(' ').filter(Boolean);
  for (const w of BLOCKED_WORDS) if (words.indexOf(w) > -1) return w;
  for (const w of BLOCKED_WORDS) if (w.length > 4 && h.indexOf(w) > -1) return w;
  return '';
}

export function isBlockedText(text) {
  const t = ' ' + String(text || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ') + ' ';
  for (const w of BLOCKED_WORDS) if (t.indexOf(' ' + w + ' ') > -1 || (w.length > 4 && t.indexOf(w) > -1)) return w;
  return '';
}

/** Turn what a child typed into a URL, or a search on a safe engine. */
export function normalize(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';
  if (/^[a-z]+:\/\//i.test(raw)) return raw;
  const looksLikeHost = /^[\w-]+(\.[\w-]+)+(\/.*)?$/.test(raw) || /^localhost(:\d+)?/.test(raw);
  if (looksLikeHost) return 'https://' + raw;
  return 'https://www.google.com/search?q=' + encodeURIComponent(raw) + '&safe=active&ss=1';
}

/** Force safe search where the engine allows it, and refuse its image and video tabs. */
export function sanitize(url) {
  let u;
  try { u = new URL(url); } catch (e) { return { ok: false, reason: 'bad-url' }; }
  const host = strip(u.hostname);
  const bad = isBlockedHost(host);
  if (bad) return { ok: false, reason: 'domain', hit: bad };
  const word = isBlockedText(decodeURIComponent(u.pathname + ' ' + u.search));
  if (word) return { ok: false, reason: 'words', hit: word };
  const cfg = SEARCH[host];
  if (cfg) {
    const q = u.searchParams.get(cfg.q) || '';
    if (q) {
      const w = isBlockedText(q);
      if (w) return { ok: false, reason: 'search', hit: w };
      if (cfg.safe) u.searchParams.set(cfg.safe.key, cfg.safe.val);
      if (cfg.extra) u.searchParams.set(cfg.extra.key, cfg.extra.val);
    }
    for (const b of cfg.bad) if ((u.pathname + u.search).toLowerCase().indexOf(b) > -1) {
      return { ok: false, reason: 'images' };
    }
  }
  return { ok: true, url: u.toString() };
}

/** Safe links out of YouTube's own search stay safe: add the restricted flag. */
export function youtubeSafe(url) {
  try {
    const u = new URL(url);
    if (strip(u.hostname).endsWith('youtube.com')) {
      u.searchParams.set('safe', 'active');
      return u.toString();
    }
  } catch (e) { }
  return url;
}

export const HOME = 'https://www.google.com/search?q=learn+something+new&safe=active&ss=1';
