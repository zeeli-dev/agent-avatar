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
const moods = new Map();
/** The expression of a state, with a moment on top. */
export const mood = (state, moment = '') => {
  const name = `${state} ${moment}`;
  if (!moods.has(name)) moods.set(name, { ...FACES[state], ...MOMENTS[moment] });
  return moods.get(name);
};
const NAMES = Object.keys(FACES.idle);
// How soon a face is what it wants to be, for each tick. Lids are quicker than anything else.
const [LIDS, REST] = [38, 17].map((rate) => 1 - Math.exp(-rate / 60));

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
const cheekOf = ({ cheeks, led }, color) => [
  ...rgb(cheeks === true ? blushOn(color) : cheeks || '#000000'),
  cheeks && !led ? 0.62 : 0,
];

/** The face somebody wears right now, on its way from one expression to the next. */
export class Faces {
  constructor() {
    Object.assign(this, FACES.idle);
    this.sent = undefined; // the numbers, as long as nobody changes colour or size
  }
  /** Puts an expression on at once. */
  wear(want) {
    Object.assign(this, want);
  }
  /** Comes a tick closer to an expression. Returns whether it is still on its way. */
  near(want) {
    let moves = false;
    for (const name of NAMES) {
      const [from, to] = [this[name], want[name]];
      if (from === to) continue;
      if (Math.abs(to - from) < 0.01) this[name] = to;
      else {
        moves = true;
        this[name] = from + (to - from) * (name === 'left' || name === 'right' ? LIDS : REST);
      }
    }
    return moves;
  }

  /** What never changes for a face `at` this place on somebody of this colour, `grown` this much. */
  #still(at, color, grown) {
    const face = placed(at);
    const { one, led, smile } = face;
    const list = (...from) => Float32Array.from(from);
    this.sent = {
      at,
      color,
      grown,
      // The mouth of somebody with one eye is wider.
      wide: (one ? 1.5 : 1) * Math.sqrt(grown),
      bend: one ? 1.3 : 1,
      mouth: !!face.mouth,
      brow: !!face.mouth && !!face.brow,
      numbers: {
        uEyes: list(face.x, face.y, one ? 0 : face.gap, face.size * grown),
        uLids: list(0, 0, 0, 0),
        uLook: list(0, 0, EYES[face.eyes], one ? 1 : 0),
        // Without a mouth it is drawn far below the picture.
        uMouth: list(face.mouth || -90, 1, 0, 0),
        uBrow: list(0, 0, 0, smile === 'cat' ? 1 : 0),
        uCheek: list(...cheekOf(face, color)),
        uFace: list(...rgb(face.ink), led ? 1 : 0),
        uFang: list(smile === 'fang' ? 1 : 0),
      },
    };
  }
  /** Adds the shader's numbers for this face to those of the body, looking at [x, y]. */
  numbers(to, at, color, [x, y] = [0, 0], grown = 1) {
    const kept = this.sent;
    if (kept?.at !== at || kept.color !== color || kept.grown !== grown) this.#still(at, color, grown);
    const { numbers, wide, bend, mouth, brow } = this.sent;
    const { uLids, uLook, uMouth, uBrow } = numbers;
    uLids[0] = this.left;
    uLids[1] = this.right;
    uLids[2] = this.arch;
    uLids[3] = this.big;
    uLook[0] = x;
    uLook[1] = y;
    if (mouth) {
      uMouth[1] = this.wide * wide;
      uMouth[2] = this.bend * bend;
      uMouth[3] = this.open;
    }
    uBrow[0] = brow ? this.brow : 0;
    uBrow[1] = this.inner;
    uBrow[2] = this.outer;
    return Object.assign(to, numbers);
  }
}
