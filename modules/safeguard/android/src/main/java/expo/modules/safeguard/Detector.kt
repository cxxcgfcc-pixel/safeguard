package expo.modules.safeguard

import java.util.Locale

/** Text matching for harmful content. Plain on-device keyword matching, no AI. */
object Detector {
  // English words are matched as whole words to limit false hits (e.g. "Essex").
  private val englishWords = listOf(
    "porn", "porno", "pornhub", "xvideos", "xnxx", "xhamster", "redtube", "youporn", "brazzers",
    "xxx", "nsfw", "hentai", "onlyfans", "nude", "nudes", "sex video", "sex videos", "sex cam",
    "milf", "blowjob", "handjob", "anal sex", "erotic video", "adult video", "camgirl"
  )
  // Arabic and Franco-Arabic, matched as substrings after normalisation.
  private val arabicWords = listOf(
    "سكس", "بورن", "اباحي", "إباحي", "افلام سكس", "نيك", "عاري", "عاريات", "شرموطة", "سحاق",
    "sex masr", "sks", "نياكة"
  )

  private val englishRegex: Regex = Regex(
    "\\b(" + englishWords.joinToString("|") { Regex.escape(it) } + ")\\b"
  )

  fun normalizeArabic(s: String): String = s
    .replace(Regex("[\\u064B-\\u065F\\u0640]"), "")
    .replace('إ', 'ا').replace('أ', 'ا').replace('آ', 'ا')
    .replace('ى', 'ي').replace('ة', 'ه')

  fun isHarmful(text: String, extra: Set<String>): Boolean {
    if (text.isBlank()) return false
    val lower = text.lowercase(Locale.ROOT)
    if (englishRegex.containsMatchIn(lower)) return true
    val ar = normalizeArabic(lower)
    for (w in arabicWords) {
      val nw = normalizeArabic(w.lowercase(Locale.ROOT))
      // short Arabic words must be a whole token to avoid hitting normal words
      if (nw.length <= 3) {
        if (ar.split(Regex("[^\\p{L}]+")).contains(nw)) return true
      } else if (ar.contains(nw)) return true
    }
    for (w in extra) {
      if (w.isNotBlank() && lower.contains(w.lowercase(Locale.ROOT))) return true
    }
    return false
  }
}
