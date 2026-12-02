// Shared by app and server. Pure JS, no deps.
const BAD_WORDS = [
  // English
  'fuck', 'fucker', 'motherfucker', 'shit', 'bullshit', 'bitch', 'asshole', 'bastard', 'dick', 'cock', 'pussy', 'cunt', 'slut', 'whore',
  'nigger', 'faggot', 'retard', 'jerkoff', 'wanker',
  // Arabic
  'كس', 'كسمك', 'كس امك', 'كسم', 'احا', 'شرموط', 'شرموطه', 'شراميط', 'متناك', 'متناكه', 'منيوك', 'منيك', 'خول', 'خولات', 'عرص', 'معرص', 'عرصه',
  'حمار', 'متخلف', 'ابن الكلب', 'ابن الوسخه', 'ابن المتناكه', 'ابن الشرموطه', 'ابن العرص', 'زب', 'زبي', 'طيز', 'قحبه', 'لبوه', 'نيك', 'نيكني', 'يلعن', 'كلب ابن كلب', 'خرا', 'كسختك', 'ولاد الكلب', 'ولاد الوسخه', 'زانيه', 'ابن الزانيه', 'خنيث',
  // Franco-Arabic
  'sharmot', 'sharmoot', 'sharmota', 'sharameet', 'metnak', 'metnaka', 'khawal', 'a7a', 'ayre', 'ayri', 'kos omak', 'ksomak', 'kosomak', 'kosom',
  'ibn el kalb', 'ibn el sharmota', 'ya khawal', 'ya ars', 'wes5', 'zeby', 'zebi',
];
const ADULT_KEYWORDS = [
  'porn', 'xxx', 'xvideos', 'xnxx', 'pornhub', 'redtube', 'youporn', 'xhamster', 'brazzers',
  'onlyfans', 'sex', 'nsfw', 'hentai', 'سكس', 'بورن', 'نيك',
];
const ADULT_DOMAINS = [
  'pornhub.com', 'xvideos.com', 'xnxx.com', 'xhamster.com', 'redtube.com', 'youporn.com',
  'brazzers.com', 'onlyfans.com', 'rule34.xxx', 'nhentai.net',
];

const MAP = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i' };

function normalize(text) {
  return String(text)
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0640]/g, '')       // Arabic diacritics, tatweel
    .replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[0134|57@$!]/g, (c) => MAP[c] || c)
    .replace(/(.)\1{2,}/g, '$1$1');              // fuuuck -> fuuck
}

const collapse = (x) => x.replace(/(.)\1+/g, '$1');

function tokensOf(text) {
  const n = normalize(text).replace(/[^a-z\u0600-\u06FF ]/g, ' ');
  const raw = n.split(/\s+/).filter(Boolean);
  // join runs of single letters: "s h i t" -> "shit"
  const out = [];
  let run = '';
  const flush = () => { if (run) { out.push(run); run = ''; } };
  raw.forEach((t) => { if (t.length === 1) run += t; else { flush(); out.push(t); } });
  flush();
  // a short run of two single letters is probably real words ("a b"): keep both forms
  return out.map(collapse);
}

function containsProfanity(text) {
  const tokens = tokensOf(text);
  const joined = tokens.join(' ');
  const glued = tokens.join('');
  return BAD_WORDS.some((w) => {
    const nw = collapse(normalize(w));
    if (nw.indexOf(' ') >= 0) return joined.includes(nw) || glued.includes(nw.replace(/ /g, ''));
    // short words (<=3 chars) must match a whole token to avoid false hits
    if (nw.length <= 3) return tokens.includes(nw);
    return tokens.some((t) => t.includes(nw));
  });
}

function hostOf(url) {
  const m = String(url).toLowerCase().match(/^[a-z]+:\/\/([^/:?#]+)/);
  return m ? m[1].replace(/^www\./, '') : '';
}

function isAdultUrl(url) {
  const u = String(url).toLowerCase();
  const host = hostOf(u);
  if (ADULT_DOMAINS.some((d) => host === d || host.endsWith('.' + d))) return true;
  return ADULT_KEYWORDS.some((k) => host.includes(k) && k.length > 3) ||
    /(porn|xxx|nsfw|hentai|سكس)/.test(u);
}

module.exports = { containsProfanity, isAdultUrl, normalize };
