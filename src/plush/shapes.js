// The sewing box. A character is a list of soft parts in a 120-unit box: x to the right, y down,
// z towards you, the middle of the body around (60, 62, 0).
//
// Every part takes the same options:
//   c      'c' its own colour, 'd' its second colour, a name from COLORS, or any '#rrggbb'
//   mat    what it is made of: fur | wool | felt | knit | smooth
//   fur    how long the hairs are, in units (0 for bare material)
//   k      how softly it melts into the parts before it
//   spin   [x, y, z] in degrees
//   pair   true draws a second one, mirrored left to right
//   paint  true only colours what is already there, with an edge `soft` units wide
//   cut    true carves it away
//   as     which soft limb it belongs to: arm | ear | wing | tail | foot | hang (a scarf's end) | rotor
//          (goes round) | body (keeps still). Worked out by itself (rig.js); say it only when that goes wrong. One word after a dash tells two apart: 'arm-back'

export const TYPES = { ball: 0, limb: 1, box: 2, ring: 3, star: 4, heart: 5, drum: 6 };
export const MATERIALS = ['fur', 'wool', 'felt', 'knit', 'smooth'];
const LENGTH = { fur: 6, wool: 4.5, felt: 1.3, knit: 1, smooth: 0 };

const three = (v) => (Array.isArray(v) ? v : [v, v, v]);
const part = (
  type,
  at,
  size,
  extra,
  { c = 'c', mat = 'fur', fur, k = 3, spin = [0, 0, 0], pair, paint, soft = 0, cut, as } = {},
) => ({
  type: TYPES[type],
  at,
  size,
  extra,
  c,
  mat,
  fur: fur ?? LENGTH[mat],
  k: paint ? soft : k,
  spin,
  pair: !!pair,
  op: paint ? 2 : cut ? 1 : 0,
  as,
});

/** A ball or an egg: r is one radius or [x, y, z]. */
export const ball = (at, r, o) => part('ball', at, three(r), 0, o);
/** A soft tube from a to b, r wide at the start and `end` wide at the end. */
export const limb = (a, b, r, end = r, o = {}) => ({ ...part('limb', a, b, r, o), end });
/** A cushion: half sizes and how round its corners are. */
export const box = (at, half, round, o) => part('box', at, half, round, o);
/** A ring facing you: `wide` to the middle of the tube, `thick` the tube. */
export const ring = (at, wide, thick, o) => part('ring', at, [wide, thick, 0], 0, o);
/** A puffy star or flower: points, how deep the dents are (0 to 1), how thick it is. */
export const star = (at, r, depth, points, dent, o) => part('star', at, [r, depth, points], dent, o);
/** A puffy heart. */
export const heart = (at, r, depth, o) => part('heart', at, [r, depth, 0], 0, o);
/** A cup, a cone or a drum: radius at the top and at the bottom, half its height, round edges. */
export const drum = (at, [top, bottom, half], round, o) => part('drum', at, [top, bottom, half], round, o);

export const quaternion = ([x, y, z]) => {
  const [a, b, c] = [x, y, z].map((deg) => (deg * Math.PI) / 360);
  const [sa, sb, sc] = [a, b, c].map(Math.sin);
  const [ca, cb, cc] = [a, b, c].map(Math.cos);
  return [
    sa * cb * cc - ca * sb * sc,
    ca * sb * cc + sa * cb * sc,
    ca * cb * sc - sa * sb * cc,
    ca * cb * cc + sa * sb * sc,
  ];
};
const mirror = (p) => ({
  ...p,
  at: [120 - p.at[0], p.at[1], p.at[2]],
  size: p.type === TYPES.limb ? [120 - p.size[0], p.size[1], p.size[2]] : p.size,
  spin: [p.spin[0], -p.spin[1], -p.spin[2]],
  mirrored: true,
});

/** What one character may have at most. */
export const MOST_PARTS = 40;
export const MOST_COLORS = 10;

/** Every part there is, the mirrored ones too. */
export const spread = (parts) => parts.flat(3).flatMap((p) => (p.pair ? [p, mirror(p)] : [p]));
