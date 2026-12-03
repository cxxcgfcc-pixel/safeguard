// SafeGuard stickers: our own drawings (no photos, nothing copyrighted).
// The AI may only pick an id from this fixed list, so it can never invent or fetch an image.
import React from 'react';
import Svg, { Circle, Path, Ellipse, Rect, G, Line } from 'react-native-svg';

export const STICKERS = {
  laugh: { label: 'ههههه', emoji: '😂' },
  love: { label: 'يا قلبي', emoji: '😍' },
  wow: { label: 'يا نهار!', emoji: '😮' },
  cool: { label: 'تمام كده', emoji: '😎' },
  sleepy: { label: 'يلا ننام', emoji: '😴' },
  sad: { label: 'خلاص بقى', emoji: '🥲' },
  think: { label: 'استنى بس', emoji: '🤔' },
  star: { label: 'نجم!', emoji: '⭐' },
  shield: { label: 'أنا معاك', emoji: '🛡️' },
  tea: { label: 'تشرب شاي؟', emoji: '🫖' },
  thumbs: { label: 'تحفة', emoji: '👍' },
  party: { label: 'مبروك!', emoji: '🎉' },
  // reaction batch: our own drawn cat and cartoon faces, the funny-reaction kind of sticker
  cat_shock: { label: 'إيه ده؟!', emoji: '🙀' },
  cat_smug: { label: 'أصلي أنا', emoji: '😏' },
  cat_sideeye: { label: 'بصلي كده؟', emoji: '👀' },
  cat_cringe: { label: 'يا ساتر', emoji: '😬' },
  cat_lol: { label: 'مش قادر', emoji: '🤣' },
  cat_dead: { label: 'خلصت خلاص', emoji: '💀' },
  face_cringe: { label: 'حاجة تكسف', emoji: '😖' },
  face_eyeroll: { label: 'فهمت خلاص', emoji: '🙄' },
  face_blown: { label: 'دماغي باظت', emoji: '🤯' },
  face_shy: { label: 'بلاش كده', emoji: '😳' },
};
export const STICKER_IDS = Object.keys(STICKERS);

const SKIN = '#FFD166';
const SKIN_EDGE = '#D9A22B';
const INK = '#3B2A0E';

// One round cartoon face; features change per sticker.
function Face({ children }) {
  return (
    <G>
      <Circle cx="60" cy="60" r="46" fill={SKIN} stroke={SKIN_EDGE} strokeWidth="3.5" />
      {children}
    </G>
  );
}

const eyesClosed = (
  <G stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
    <Path d="M38 56 q9 -10 18 0" />
    <Path d="M64 56 q9 -10 18 0" />
  </G>
);
const eyesOpen = (
  <G>
    <Ellipse cx="47" cy="54" rx="6" ry="8" fill={INK} />
    <Ellipse cx="73" cy="54" rx="6" ry="8" fill={INK} />
  </G>
);

const DRAW = {
  laugh: (
    <Face>
      {eyesClosed}
      <Path d="M36 68 q24 26 48 0 q-24 12 -48 0" fill="#8A3B12" />
      <Path d="M42 70 q18 8 36 0" stroke="#FFFFFF" strokeWidth="5" fill="none" strokeLinecap="round" />
    </Face>
  ),
  love: (
    <Face>
      <Path d="M47 60 c-7 -10 -18 -2 -8 8 l8 8 8 -8 c10 -10 -1 -18 -8 -8z" fill="#E8483F" />
      <Path d="M73 60 c-7 -10 -18 -2 -8 8 l8 8 8 -8 c10 -10 -1 -18 -8 -8z" fill="#E8483F" />
      <Path d="M46 84 q14 12 28 0" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
    </Face>
  ),
  wow: (
    <Face>
      <Ellipse cx="47" cy="52" rx="7" ry="9" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
      <Ellipse cx="73" cy="52" rx="7" ry="9" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
      <Circle cx="47" cy="53" r="3" fill={INK} />
      <Circle cx="73" cy="53" r="3" fill={INK} />
      <Ellipse cx="60" cy="82" rx="10" ry="12" fill="#8A3B12" />
    </Face>
  ),
  cool: (
    <Face>
      <Rect x="32" y="46" width="24" height="15" rx="5" fill={INK} />
      <Rect x="64" y="46" width="24" height="15" rx="5" fill={INK} />
      <Line x1="56" y1="52" x2="64" y2="52" stroke={INK} strokeWidth="4" />
      <Path d="M46 82 q16 8 30 -4" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
    </Face>
  ),
  sleepy: (
    <Face>
      {eyesClosed}
      <Ellipse cx="60" cy="82" rx="8" ry="6" fill="#8A3B12" />
      <Path d="M92 26 h14 l-14 14 h14" stroke="#6C7BFF" strokeWidth="4" fill="none" strokeLinecap="round" />
    </Face>
  ),
  sad: (
    <Face>
      {eyesOpen}
      <Path d="M42 86 q18 -14 36 0" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
      <Path d="M78 62 c4 8 7 11 7 14 a7 7 0 0 1 -14 0 c0 -3 3 -6 7 -14z" fill="#4FA8FF" />
    </Face>
  ),
  think: (
    <Face>
      <Ellipse cx="47" cy="54" rx="6" ry="8" fill={INK} />
      <Path d="M64 54 q9 -8 18 0" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
      <Path d="M46 84 q14 -6 28 2" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
      <Circle cx="98" cy="30" r="4" fill={INK} />
      <Circle cx="104" cy="18" r="6" fill={INK} />
    </Face>
  ),
  star: (
    <Path d="M60 14 l12 26 28 4 -20 20 5 28 -25 -13 -25 13 5 -28 -20 -20 28 -4z" fill="#FFC93C" stroke="#D9A22B" strokeWidth="3" />
  ),
  shield: (
    <G>
      <Path d="M60 14 l34 12 v28 c0 22 -16 38 -34 46 -18 -8 -34 -24 -34 -46 V26z" fill="#4FA8FF" stroke="#2C6FB8" strokeWidth="3.5" />
      <Path d="M46 60 l10 11 20 -22" stroke="#FFFFFF" strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </G>
  ),
  tea: (
    <G>
      <Path d="M38 40 h44 l-6 54 a8 8 0 0 1 -8 7 h-16 a8 8 0 0 1 -8 -7z" fill="#C8813A" stroke="#8A5520" strokeWidth="3.5" />
      <Path d="M38 40 h44 l-2 14 h-40z" fill="#E0A05A" />
      <Path d="M50 30 q6 -10 0 -18" stroke="#9AA5B1" strokeWidth="4" fill="none" strokeLinecap="round" />
      <Path d="M68 30 q6 -10 0 -18" stroke="#9AA5B1" strokeWidth="4" fill="none" strokeLinecap="round" />
    </G>
  ),
  thumbs: (
    <G>
      <Rect x="26" y="56" width="20" height="42" rx="6" fill="#4FA8FF" stroke="#2C6FB8" strokeWidth="3" />
      <Path d="M50 98 v-34 q0 -8 8 -14 l10 -16 q6 -10 12 -4 q6 6 0 18 l-4 8 h14 q8 0 6 9 l-8 28 q-2 7 -10 7z" fill="#FFD166" stroke={SKIN_EDGE} strokeWidth="3" />
    </G>
  ),
  party: (
    <G>
      <Face>
        {eyesClosed}
        <Path d="M40 72 q20 22 40 0 q-20 10 -40 0" fill="#8A3B12" />
      </Face>
      <Path d="M60 4 l16 26 h-32z" fill="#E8483F" stroke="#B7322B" strokeWidth="3" />
      <Circle cx="60" cy="6" r="5" fill="#FFC93C" />
    </G>
  ),
};


// ---- reaction batch: a cartoon cat (ours) and a few extra faces ----
const FUR = '#F4A85C';
const FUR_EDGE = '#C97B2E';
const CAT_INK = '#3A2410';

function Cat({ children }) {
  return (
    <G>
      <Path d="M30 42 L25 13 L50 31 Z" fill={FUR} stroke={FUR_EDGE} strokeWidth="3.2" strokeLinejoin="round" />
      <Path d="M90 42 L95 13 L70 31 Z" fill={FUR} stroke={FUR_EDGE} strokeWidth="3.2" strokeLinejoin="round" />
      <Path d="M31 40 L28 22 L44 33 Z" fill="#F7BFA0" />
      <Path d="M89 40 L92 22 L76 33 Z" fill="#F7BFA0" />
      <Ellipse cx="60" cy="64" rx="42" ry="37" fill={FUR} stroke={FUR_EDGE} strokeWidth="3.4" />
      <Path d="M33 64 L14 60 M33 71 L15 73" stroke={CAT_INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
      <Path d="M87 64 L106 60 M87 71 L105 73" stroke={CAT_INK} strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
      <Path d="M56 70 q4 5 8 0" stroke={CAT_INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      {children}
    </G>
  );
}
const catPupils = (dx, dy) => (
  <G>
    <Circle cx="46" cy="54" r="10" fill="#FFFFFF" stroke={CAT_INK} strokeWidth="2.4" />
    <Circle cx="74" cy="54" r="10" fill="#FFFFFF" stroke={CAT_INK} strokeWidth="2.4" />
    <Circle cx={46 + dx} cy={54 + dy} r="4.2" fill={CAT_INK} />
    <Circle cx={74 + dx} cy={54 + dy} r="4.2" fill={CAT_INK} />
  </G>
);
const sweat = (
  <Path d="M100 42 c4 8 7 11 7 14 a7 7 0 0 1 -14 0 c0 -3 3 -6 7 -14z" fill="#4FA8FF" />
);

Object.assign(DRAW, {
  cat_shock: (
    <Cat>
      {catPupils(0, 0)}
      <Ellipse cx="60" cy="86" rx="9" ry="11" fill="#7A2B12" />
      <Path d="M42 30 q6 -8 12 -2" stroke={CAT_INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <Path d="M78 28 q6 -6 12 2" stroke={CAT_INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </Cat>
  ),
  cat_smug: (
    <Cat>
      <Path d="M36 54 q10 -9 20 0" stroke={CAT_INK} strokeWidth="4.2" fill="none" strokeLinecap="round" />
      <Path d="M66 54 q10 -9 20 0" stroke={CAT_INK} strokeWidth="4.2" fill="none" strokeLinecap="round" />
      <Path d="M44 84 q18 10 32 -6" stroke={CAT_INK} strokeWidth="4.2" fill="none" strokeLinecap="round" />
      <Circle cx="92" cy="78" r="5" fill="#F58EA8" opacity="0.6" />
    </Cat>
  ),
  cat_sideeye: (
    <Cat>
      {catPupils(6, -1)}
      <Path d="M46 84 q14 4 26 -2" stroke={CAT_INK} strokeWidth="4" fill="none" strokeLinecap="round" />
    </Cat>
  ),
  cat_cringe: (
    <Cat>
      <Path d="M36 56 l20 6 l-20 6" stroke={CAT_INK} strokeWidth="3.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M84 56 l-20 6 l20 6" stroke={CAT_INK} strokeWidth="3.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M44 82 q6 6 12 0 q6 6 12 0 q6 6 10 -1" stroke={CAT_INK} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      {sweat}
    </Cat>
  ),
  cat_lol: (
    <Cat>
      <Path d="M36 56 q10 -10 20 0" stroke={CAT_INK} strokeWidth="4.2" fill="none" strokeLinecap="round" />
      <Path d="M64 56 q10 -10 20 0" stroke={CAT_INK} strokeWidth="4.2" fill="none" strokeLinecap="round" />
      <Path d="M40 78 q20 22 40 0 q-20 10 -40 0" fill="#7A2B12" />
      <Path d="M48 88 q12 8 24 0" fill="#F58EA8" />
      <Path d="M30 62 c-6 6 -8 12 -4 15 c4 3 8 -4 4 -15z" fill="#4FA8FF" />
      <Path d="M90 62 c6 6 8 12 4 15 c-4 3 -8 -4 -4 -15z" fill="#4FA8FF" />
    </Cat>
  ),
  cat_dead: (
    <Cat>
      <Path d="M38 46 l16 16 M54 46 l-16 16" stroke={CAT_INK} strokeWidth="3.6" strokeLinecap="round" />
      <Path d="M66 46 l16 16 M82 46 l-16 16" stroke={CAT_INK} strokeWidth="3.6" strokeLinecap="round" />
      <Path d="M44 86 h32" stroke={CAT_INK} strokeWidth="4" strokeLinecap="round" />
      {sweat}
    </Cat>
  ),
  face_cringe: (
    <Face>
      <Path d="M36 54 l20 6 l-20 6" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M84 54 l-20 6 l20 6" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Rect x="44" y="78" width="32" height="12" rx="4" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
      <Path d="M52 78 v12 M60 78 v12 M68 78 v12" stroke={INK} strokeWidth="2" />
      <Path d="M98 40 c4 8 7 11 7 14 a7 7 0 0 1 -14 0 c0 -3 3 -6 7 -14z" fill="#4FA8FF" />
    </Face>
  ),
  face_eyeroll: (
    <Face>
      <Circle cx="47" cy="54" r="10" fill="#FFFFFF" stroke={INK} strokeWidth="2.4" />
      <Circle cx="73" cy="54" r="10" fill="#FFFFFF" stroke={INK} strokeWidth="2.4" />
      <Circle cx="47" cy="49" r="4" fill={INK} />
      <Circle cx="73" cy="49" r="4" fill={INK} />
      <Path d="M44 84 h32" stroke={INK} strokeWidth="4" strokeLinecap="round" />
    </Face>
  ),
  face_blown: (
    <Face>
      <Circle cx="47" cy="54" r="11" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" />
      <Circle cx="73" cy="54" r="11" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" />
      <Circle cx="47" cy="54" r="4.4" fill={INK} />
      <Circle cx="73" cy="54" r="4.4" fill={INK} />
      <Ellipse cx="60" cy="82" rx="13" ry="10" fill="#7A2B12" />
      <Path d="M14 40 l-8 -6 M106 40 l8 -6 M20 62 l-10 2 M100 62 l10 2" stroke="#FFB020" strokeWidth="4" strokeLinecap="round" />
    </Face>
  ),
  face_shy: (
    <Face>
      {eyesOpen}
      <Circle cx="36" cy="74" r="8" fill="#F58EA8" opacity="0.65" />
      <Circle cx="84" cy="74" r="8" fill="#F58EA8" opacity="0.65" />
      <Path d="M50 84 q10 6 20 0" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
    </Face>
  ),
});

export function Sticker({ id, size = 104 }) {
  const art = DRAW[id] || DRAW.laugh;
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      {art}
    </Svg>
  );
}
