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

export function Sticker({ id, size = 104 }) {
  const art = DRAW[id] || DRAW.laugh;
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      {art}
    </Svg>
  );
}
