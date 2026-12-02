// Shared by app and server. Pure JS, no deps.
const BAD_WORDS = [
  // English
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'cunt', 'slut', 'whore',
  // Arabic / Franco-Arabic (extend this list as needed)
  'كس', 'شرموط', 'شرموطة', 'متناك', 'خول', 'عرص', 'ابن الكلب', 'ابن الوسخة', 'منيوك', 'زب',
  'sharmot', 'metnak', 'khawal', 'a7a', 'ayre', 'kos omak', 'ksomak',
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

function containsProfanity(text) {
  const n = normalize(text);
  const squeezed = n.replace(/[^a-z\u0600-\u06FF ]/g, '');
  const tokens = squeezed.split(/\s+/);
  return BAD_WORDS.some((w) => {
    const nw = normalize(w);
    // short words (<=3 chars) must match a whole token to avoid false hits
    if (nw.length <= 3) return tokens.includes(nw);
    return squeezed.includes(nw) || squeezed.replace(/(.)\1/g, '$1').includes(nw);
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
