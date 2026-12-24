// Faces. A character says where its eyes and mouth are; a mood says what they do. Both end up as the
// few numbers the shader draws from, so one expression can melt into the next.

import { rgb } from '../core/colors.js';

const INK = '#170f29';

// left, right: how far each eye is open. arch: the curve of a closed eye, up is negative.
// big: eye size. wide, bend, open: the mouth. brow: shown, inner end, outer end.
const FACES = {
  idle: { left: 1, right: 1, arch: 0.3, big: 1, wide: 4.6, bend: 3, open: 0, brow: 0, inner: 0, outer: 0 },
  working: {
    left: 0.86,
    right: 0.86,
    arch: 0.3,
    big: 1,
    wide: 3.6,
    bend: 1.6,
    open: 0,
    brow: 1,
    inner: -0.4,
    outer: -0.4,
  },
  attention: {
    left: 1,
    right: 1,
    arch: 0.3,
    big: 1.17,
    wide: 3.3,
    bend: 0,
    open: 0.55,
    brow: 1,
    inner: -3.6,
    outer: -2.4,
  },
  done: { left: 0, right: 0, arch: -1, big: 1.06, wide: 6.8, bend: 3, open: 1, brow: 0, inner: 0, outer: 0 },
  sleeping: { left: 0, right: 0, arch: 0.7, big: 1, wide: 2.2, bend: 0, open: 0.26, brow: 0, inner: 0, outer: 0 },
  error: {
    left: 0.92,
    right: 0.92,
    arch: 0.3,
    big: 0.94,
    wide: 4.8,
    bend: -2.8,
    open: 0,
    brow: 1,
    inner: -2.8,
    outer: 1.8,
  },
};
// What a moment changes, for as long as it lasts.
const MOMENTS = {
  blink: { left: 0, right: 0 },
  blinks: { left: 0, right: 0 },
  wink: { right: 0, arch: -0.7, wide: 5.6, bend: 4 },
  laugh: FACES.done,
  twirl: FACES.done,
  trick: FACES.done,
  wow: FACES.attention,
};
export const mood = (state, moment) => ({ ...FACES[state], ...MOMENTS[moment] });

// Cheeks have to show on every colour: lighter on red, stronger on pink, coral on yellow and orange.
const BLUSH = { cherry: '#ffa3bf', bubblegum: '#ff3f8b', tangerine: '#ff6f86', honey: '#ff8272', cocoa: '#ff7f8c' };
const blushOn = (color) => BLUSH[color] ?? '#ff5f93';
const EYES = { dot: 0, pop: 1, led: 0 };

/** Where a character's face sits and what it is made of, with everything it left out filled in. */
export const placed = (at) => {
  const led = at.eyes === 'led';
  const whole = { x: 60, y: 52, gap: 16, size: 1, eyes: 'dot', one: false, smile: 'smile', cheeks: true, brow: true };
  return { ...whole, mouth: (at.y ?? whole.y) + 13, ink: led ? '#9bfff0' : INK, led, ...at };
};
// The mouth of somebody with one eye is wider. Without a mouth it is drawn far below the picture.
const mouthOf = ({ mouth, one }, m, grown) =>
  mouth ? [mouth, m.wide * (one ? 1.5 : 1) * Math.sqrt(grown), m.bend * (one ? 1.3 : 1), m.open] : [-90, 1, 0, 0];
const cheekOf = ({ cheeks, led }, color) => [
  ...rgb(cheeks === true ? blushOn(color) : cheeks || '#000000'),
  cheeks && !led ? 0.62 : 0,
];

/** The shader's numbers for a face `at` this place, wearing the expression `m`, looking at [x, y]. */
export const faceNumbers = (at, color, m, [x, y] = [0, 0], grown = 1) => {
  const face = placed(at);
  const { one, led, smile } = face;
  return {
    uEyes: [face.x, face.y, one ? 0 : face.gap, face.size * grown],
    uLids: [m.left, m.right, m.arch, m.big],
    uLook: [x, y, EYES[face.eyes], one ? 1 : 0],
    uMouth: mouthOf(face, m, grown),
    uBrow: [face.mouth && face.brow ? m.brow : 0, m.inner, m.outer, smile === 'cat' ? 1 : 0],
    uCheek: cheekOf(face, color),
    uFace: [...rgb(face.ink), led ? 1 : 0],
    uFang: [smile === 'fang' ? 1 : 0],
  };
};
