// SafeGuard memes: our own drawn frames, captions written by the AI and drawn locally as text.
// Nothing is downloaded, no photos, no third-party meme images.
import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Circle, Path, Rect, Ellipse, G } from 'react-native-svg';

export const FRAMES = ['top', 'bubble', 'split', 'sheet'];

const SKIN = '#FFD166';
const SKIN_EDGE = '#D9A22B';
const INK = '#3B2A0E';

function LittleFace({ x, y, r }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={SKIN} stroke={SKIN_EDGE} strokeWidth="2.5" />
      <Ellipse cx={x - r * 0.32} cy={y - r * 0.15} rx={r * 0.12} ry={r * 0.16} fill={INK} />
      <Ellipse cx={x + r * 0.32} cy={y - r * 0.15} rx={r * 0.12} ry={r * 0.16} fill={INK} />
      <Path d={'M' + (x - r * 0.4) + ' ' + (y + r * 0.3) + ' q' + r * 0.4 + ' ' + r * 0.45 + ' ' + r * 0.8 + ' 0'} stroke={INK} strokeWidth={r * 0.14} fill="none" strokeLinecap="round" />
    </G>
  );
}

function Scene({ id }) {
  if (id === 'top') {
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 220">
        <Rect x="0" y="0" width="320" height="220" fill="#BFE3FF" />
        <Circle cx="268" cy="46" r="26" fill="#FFD166" />
        <Path d="M0 170 q70 -50 140 0 q70 50 180 -10 v60 H0z" fill="#8FD3A6" />
        <Path d="M0 196 q90 -34 180 4 q70 30 140 -6 v26 H0z" fill="#6FC48C" />
        <LittleFace x={96} y={148} r={26} />
        <Rect x="0" y="0" width="320" height="52" fill="rgba(15,23,42,0.55)" />
      </Svg>
    );
  }
  if (id === 'bubble') {
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 220">
        <Rect x="0" y="0" width="320" height="220" fill="#EAF2FF" />
        <Path d="M18 30 h196 a18 18 0 0 1 18 18 v78 a18 18 0 0 1 -18 18 h-96 l-34 30 v-30 h-66 a18 18 0 0 1 -18 -18 V48 a18 18 0 0 1 18 -18z" fill="#FFFFFF" stroke="#B9CDE8" strokeWidth="3" />
        <LittleFace x={266} y={140} r={34} />
      </Svg>
    );
  }
  if (id === 'split') {
    return (
      <Svg width="100%" height="100%" viewBox="0 0 320 220">
        <Rect x="0" y="0" width="320" height="220" fill="#FFF6E5" />
        <Rect x="0" y="0" width="320" height="46" fill="rgba(15,23,42,0.6)" />
        <Rect x="0" y="174" width="320" height="46" fill="rgba(15,23,42,0.6)" />
        <LittleFace x={160} y={110} r={46} />
      </Svg>
    );
  }
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 220">
      <Rect x="0" y="0" width="320" height="220" fill="#6C7BFF" />
      <Path d="M0 150 q80 -40 160 0 q80 40 160 0 v70 H0z" fill="#27D3B5" opacity="0.55" />
      <Path d="M60 40 l10 22 24 3 -17 17 4 24 -21 -11 -21 11 4 -24 -17 -17 24 -3z" fill="#FFD166" opacity="0.95" />
    </Svg>
  );
}

// A meme: our frame plus the caption text drawn on top by React Native, so Arabic shapes correctly.
export function Meme({ frame, caption, caption2, width = 280 }) {
  const id = FRAMES.indexOf(frame) > -1 ? frame : 'top';
  const h = Math.round(width * 0.6875);
  const bar = { position: 'absolute', left: 8, right: 8, color: '#fff', fontWeight: '800', textAlign: 'center', textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 3 };
  return (
    <View style={{ width, height: h, borderRadius: 12, overflow: 'hidden', backgroundColor: '#EAF2FF' }}>
      <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
        <Scene id={id} />
      </View>
      {id === 'top' && <Text style={[bar, { top: 8, fontSize: Math.max(12, Math.round(width * 0.055)) }]}>{caption}</Text>}
      {id === 'bubble' && <Text style={{ position: 'absolute', left: 22, right: Math.round(width * 0.36), top: 34, color: '#14213D', fontWeight: '700', textAlign: 'center', fontSize: Math.max(11, Math.round(width * 0.05)) }}>{caption}</Text>}
      {id === 'split' && <Text style={[bar, { top: 10, fontSize: Math.max(11, Math.round(width * 0.05)) }]}>{caption}</Text>}
      {id === 'split' && <Text style={[bar, { bottom: 10, fontSize: Math.max(11, Math.round(width * 0.05)) }]}>{caption2 || ''}</Text>}
      {id === 'sheet' && <Text style={[bar, { top: Math.round(h * 0.34), fontSize: Math.max(13, Math.round(width * 0.065)) }]}>{caption}</Text>}
    </View>
  );
}
