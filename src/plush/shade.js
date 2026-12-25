// What throws a shadow on the floor under a toy: an egg for each of its bigger parts, and where those are right now.
import { SHAPES } from './shaders.js';
import { TYPES } from './shapes.js';

const BODY = 8; // is no limb
/** The bigger parts and those near the ground, each as an egg. `parts` are those of mesh.js. */
export const shapesOf = (parts) =>
  parts
    .filter((p) => !p.op)
    .flatMap(({ type, low, high, limb, ...p }) => {
      const on = limb ? limb - 1 : BODY;
      if (type === TYPES.limb)
        return [
          { at: [p.x, p.y, p.z], girth: [p.extra, p.extra, p.extra], limb: on },
          { at: [p.sx, p.sy, p.sz], girth: [p.end, p.end, p.end], limb: on },
        ];
      if (type === TYPES.drum && Math.abs(p.m[4]) > 0.9)
        return [
          { at: [p.x, p.y - p.sz * 0.5, p.z], girth: [p.sx, p.sz * 0.5, p.sx], limb: on },
          { at: [p.x, p.y + p.sz * 0.5, p.z], girth: [p.sy, p.sz * 0.5, p.sy], limb: on },
        ];
      // A heart and a star are wide where they are high.
      const full = type === TYPES.heart || type === TYPES.star ? 0.7 : 1;
      return [
        { at: low.map((v, i) => (v + high[i]) / 2), girth: high.map((v, i) => ((v - low[i]) / 2) * full), limb: on },
      ];
    })
    .map((egg) => ({ ...egg, near: (egg.girth[0] * egg.girth[2]) / (6 + Math.max(0, 106 - egg.at[1] - egg.girth[1])) }))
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
/** `bent` and `swing` of shaders.js for the middle of one egg; what a finger does there nobody sees on the floor. */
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
