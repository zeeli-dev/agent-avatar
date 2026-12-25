// What throws a shadow on the floor under a toy: a simple shape for each of its bigger parts, and where those are right now.
import { SHAPES } from './shaders.js';
import { TYPES } from './shapes.js';

const BODY = 8; // is no limb
/** A part as one or two simple shapes: where, how wide, and what the shader has to know, see `uGirth` there. */
const simple = ({ type, low, high, ...p }) => {
  const egg = (at, half) => ({ at, wide: half[0] * half[2], low: at[1] + half[1], girth: [...half, 0] });
  if (type === TYPES.limb)
    return [egg([p.x, p.y, p.z], [p.extra, p.extra, p.extra]), egg([p.sx, p.sy, p.sz], [p.end, p.end, p.end])];
  const round = Math.max(p.extra, 0.1);
  if (type === TYPES.drum && Math.abs(p.m[4]) > 0.9) {
    const girth = [p.sx - round, p.sy - round, p.sz - round, round];
    return [{ at: [p.x, p.y, p.z], wide: p.sy * p.sy, low: p.y + p.sz, girth }];
  }
  // A heart and a star are wide where they are high.
  const full = type === TYPES.heart || type === TYPES.star ? 0.7 : 1;
  return [
    egg(
      low.map((v, i) => (v + high[i]) / 2),
      high.map((v, i) => ((v - low[i]) / 2) * full),
    ),
  ];
};
/** The bigger parts and those near the ground. `parts` are those of mesh.js. */
export const shapesOf = (parts) =>
  parts
    .filter((p) => !p.op)
    .flatMap((p) => simple(p).map((one) => ({ ...one, limb: p.limb ? p.limb - 1 : BODY })))
    .map((one) => ({ ...one, near: one.wide / (6 + Math.max(0, 106 - one.low)) }))
    .sort((a, b) => b.near - a.near)
    .slice(0, SHAPES);

const three = (list, i) => [list[i * 3], list[i * 3 + 1], list[i * 3 + 2]];
/** `spun` of shaders.js: a turn is its axis, as long as the tangent of half its angle. */
const spun = ([a, b, c], [x, y, z]) => {
  const [u, v, w] = [b * z - c * y, c * x - a * z, a * y - b * x];
  const k = 2 / (1 + a * a + b * b + c * c);
  return [x + (u + b * w - c * v) * k, y + (v + c * u - a * w) * k, z + (w + a * v - b * u) * k];
};
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** `bent` and `swing` of shaders.js for the middle of one shape; what a finger does there nobody sees on the floor. */
export const standsAt = ({ at: [x, y, z], limb }, pose) => {
  if (limb < BODY) {
    const [set, i] = [limb < 4 ? 'A' : 'B', limb % 4];
    const root = three(pose[`uRoot${set}`], i);
    const turn = three(pose[`uSwing${set}`], i).map((v) => v * 0.8);
    const nod = pose.uHead.map((v) => v * pose[`uBent${set}`][i]);
    const joint = three(pose[`uJoint${set}`], i);
    return spun(nod, spun(turn, [x - root[0], y - root[1], z - root[2]])).map((v, j) => v + joint[j]);
  }
  const [low, high, mx, mz] = pose.uNeck;
  const [sunk, upTo, wider, tall] = pose.uSink;
  const h = pose.uFloor[1] - y;
  const t = h / tall - 0.34;
  const bulge = 1 / (1 + 11 * t * t);
  const wide = 1 + wider * bulge;
  const from = [
    (x - mx) * wide + pose.uBelly[0] * bulge,
    y + sunk * smooth(3, upTo, h) - low,
    (z - mz) * wide + pose.uBelly[1] * bulge,
  ];
  const share = smooth(low, high, y);
  const [u, v, w] = spun(
    pose.uHead.map((k) => k * share),
    from,
  );
  return [u + mx, v + low, w + mz];
};
