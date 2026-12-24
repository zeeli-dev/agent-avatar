// Finds the limbs of a character. Its parts are only shapes; here they become a body with soft arms, ears,
// feet, wings and tails, each with the place where it is sewn on, so motion.js can swing them.
import { placed } from './face.js';
import { quaternion, spread, TYPES } from './shapes.js';

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const length = (v) => Math.hypot(...v);
export const unit = (v) => v.map((x) => x / (length(v) || 1));
const mean = (list) => list.reduce((sum, v) => add(sum, v, 1 / list.length), [0, 0, 0]);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const turn = ([x, y, z, w], v) => {
  const u = [x, y, z];
  return add(v, cross(u, add(cross(u, v), v, w)), 2);
};
const back = ([x, y, z, w]) => [-x, -y, -z, w];

/** How big a part is along its own x, y and z, seen as an egg. */
const eggOf = ({ type, size, extra }) => {
  if (type === TYPES.ring) return [size[0] + size[1], size[0] + size[1], size[1]];
  if (type === TYPES.drum) return [(size[0] + size[1]) / 2, size[2], (size[0] + size[1]) / 2];
  if (type === TYPES.star) return [size[0] * (1 - extra / 2), size[0] * (1 - extra / 2), size[1]];
  if (type === TYPES.heart) return [size[0], size[0], size[1]];
  return size;
};
/** The same for a box that holds it. Eggs and stars never fill their corners. */
const sizeOf = (p) =>
  p.type === TYPES.box || p.type === TYPES.drum ? [...eggOf(p)].map((v) => v * 1.1) : [Math.max(...eggOf(p)), 0, 0];
const deep = (egg, q) => {
  const [a, b] = [Math.hypot(...q.map((v, i) => v / egg[i])), Math.hypot(...q.map((v, i) => v / egg[i] ** 2))];
  return (a * (a - 1)) / Math.max(b, 1e-4);
};

/** About how far a point is from a part. The shader knows it exactly; this is enough to find a limb or a finger. */
const away = (p, at) => {
  if (p.type === TYPES.limb) {
    const along = add(p.size, p.at, -1);
    const t = Math.max(0, Math.min(1, dot(add(at, p.at, -1), along) / (dot(along, along) || 1)));
    return length(add(at, add(p.at, along, t), -1)) - (p.extra + (p.end - p.extra) * t);
  }
  const q = turn(back(quaternion(p.spin)), add(at, p.at, -1));
  if (p.type === TYPES.ring) return Math.hypot(Math.hypot(q[0], q[1]) - p.size[0], q[2]) - p.size[1];
  if (p.type !== TYPES.box) return deep(eggOf(p), q);
  const out = q.map((v, i) => Math.abs(v) - p.size[i]);
  return length(out.map((v) => Math.max(v, 0))) + Math.min(Math.max(...out), 0);
};
const nearest = (parts, at) => parts.reduce((best, p) => Math.min(best, away(p, at)), 1e3);

/** Points spread over a part: enough to see where it sticks out, and what it touches. */
const pointsOf = (p) => {
  if (p.type === TYPES.limb) return [0, 0.25, 0.5, 0.75, 1].map((t) => add(p.at, add(p.size, p.at, -1), t));
  const q = quaternion(p.spin);
  const ends = eggOf(p).flatMap((r, i) => [-0.85, 0.85].map((k) => [0, 1, 2].map((j) => (i === j ? r * k : 0))));
  return [p.at, ...ends.map((v) => add(p.at, turn(q, v)))];
};
const bulk = (p) =>
  p.type === TYPES.limb ? length(add(p.size, p.at, -1)) * p.extra * p.extra : eggOf(p).reduce((a, b) => a * b);
const thin = (p) => p.type !== TYPES.limb && Math.min(...eggOf(p)) < Math.max(...eggOf(p)) * 0.4;

const LIMBS = 8;
const HARD = 8;
const OUT = 5; // sticks out this far, or it is only something sewn on the skin

/** The big parts in the middle carry everything else. */
const trunkOf = (solid) => {
  const most = Math.max(...solid.filter((p) => p.type !== TYPES.ring).map(bulk));
  return solid.filter(
    (p) =>
      (!p.as || p.as === 'body') && ((bulk(p) > most * 0.2 && !thin(p)) || (p.type === TYPES.ring && p.size[0] > 15)),
  );
};

const KINDS = ['arm', 'ear', 'wing', 'tail', 'foot', 'hang', 'rotor'];
const kindOf = (parts, points, trunk) => {
  if (parts.some((p) => thin(p) && Math.max(...eggOf(p)) > 16)) return 'wing';
  const ys = trunk.flatMap(pointsOf).map((p) => p[1]);
  const [top, foot] = [Math.min(...ys), Math.max(...ys)];
  const middle = mean(points);
  if (Math.max(...points.map((p) => p[1])) > 99 && middle[1] > 82) return 'foot';
  if (middle[1] < top + (foot - top) * 0.2) return 'ear';
  return Math.min(...points.map((p) => p[2])) < -30 ? 'tail' : 'arm';
};

/** A left arm and a right one are two limbs; a tail with two fins is one. A lone part far out joins its side. */
const nameOf = ({ as, pair, mirrored, at }) => {
  if (as === 'tail' || (!pair && (as === 'hang' || as.includes('-') || Math.abs(at[0] - 60) < 30))) return as;
  return `${as} ${pair ? !!mirrored : at[0] > 60}`;
};

/** Parts that stick out and touch each other move as one. */
const gather = (loose, trunk) => {
  const groups = [];
  for (const p of loose) {
    const own = pointsOf(p);
    const name = p.as && nameOf(p);
    const touching = groups.filter((g) =>
      name || g.name
        ? name === g.name
        : g.parts.some((o) => own.some((at) => away(o, at) < 1) || pointsOf(o).some((at) => away(p, at) < 1)),
    );
    const all = { name, as: p.as, parts: [p, ...touching.flatMap((g) => g.parts)] };
    for (const g of touching) groups.splice(groups.indexOf(g), 1);
    groups.push(all);
  }
  return groups.map(({ as, parts }) => {
    const points = parts.flatMap(pointsOf);
    const kind = as?.split('-')[0];
    return { parts, points, kind: KINDS.includes(kind) ? kind : kindOf(parts, points, trunk), at: mean(points) };
  });
};
/** How little two groups belong together: far apart, of another kind, or on the other side. */
const apart = (a, b) =>
  length(add(a.at, b.at, -1)) + (a.kind === b.kind ? 0 : 60) + (a.at[0] > 60 === b.at[0] > 60 ? 0 : 40);
/** Somebody with more limbs than there is room for moves the two nearest as one. */
const fewer = (groups) => {
  while (groups.length > LIMBS) {
    const pairs = groups.flatMap((a, i) => groups.slice(i + 1).map((b) => [apart(a, b), a, b]));
    const [, a, b] = pairs.reduce((best, pair) => (pair[0] < best[0] ? pair : best));
    groups.splice(groups.indexOf(b), 1);
    Object.assign(a, { parts: [...a.parts, ...b.parts], points: [...a.points, ...b.points] });
    a.at = mean(a.points);
  }
  return groups;
};

const middleOf = (p) => (p.type === TYPES.limb ? mean([p.at, p.size]) : p.at);
const bulkWide = (p) => length(add(p.size, p.at, -1)) / 2 + Math.max(p.extra, p.end);

/** Where a limb is sewn on, and which way and how far it reaches from there. */
const limbOf = ({ parts, points, kind }, trunk) => {
  const depth = (at) => Math.abs(nearest(trunk, at) + 1.5);
  const inner = [...points].sort((a, b) => depth(a) - depth(b)).slice(0, 2);
  // Something that only leans on the body turns where it touches it.
  let root = mean(inner);
  for (let i = 0; i < 4; i++) {
    const d = nearest(trunk, root) + 1.5;
    if (d < 0) break;
    const slope = [0, 1, 2].map(
      (axis) =>
        nearest(
          trunk,
          root.map((v, j) => v + (j === axis)),
        ) -
        (d - 1.5),
    );
    root = add(root, unit(slope), -d);
  }
  const out = points.filter((at) => nearest(trunk, at) > 0);
  const reach = add(mean(out.length ? out : points), root, -1);
  const far = Math.max(...points.map((at) => length(add(at, root, -1))));
  const [joint] = [...parts].sort((a, b) => depth(a.at) - depth(b.at));
  return {
    kind,
    parts,
    soft: Math.min(joint.k, 7),
    root,
    way: unit(reach),
    long: Math.max(6, length(reach)),
    far,
    side: Math.sign(root[0] + reach[0] * 0.5 - 60),
  };
};

/** How much those in the same half are in each other's way. */
const crowdOf = (near, half) =>
  near.reduce((sum, row, i) => row.reduce((all, v, j) => (half[i] === half[j] ? all + v : all), sum), 0);
/**
 * Eight places in two halves. A limb may swing through the room of one in the other half, so neighbours sit
 * apart: slots 0 to 3 are looked up on their own, and so are 4 to 7.
 */
const seat = (limbs) => {
  // An arm goes further than a foot.
  const room = ({ kind }) => ({ arm: 3, wing: 3, foot: 0.6 })[kind] ?? 1;
  const middle = (limb) => add(limb.root, limb.way, limb.long);
  const near = limbs.map((a) =>
    limbs.map((b) => (a === b ? 0 : (room(a) * room(b)) / Math.max(4, length(add(middle(a), middle(b), -1))) ** 2)),
  );
  let best = [1e9, 0];
  for (let set = 0; set < 1 << limbs.length; set++) {
    const half = limbs.map((_, i) => (set >> i) & 1);
    const right = half.filter(Boolean).length;
    if (Math.max(right, limbs.length - right) > LIMBS / 2) continue;
    const crowd = crowdOf(near, half);
    if (crowd < best[0]) best = [crowd, half];
  }
  const next = [0, LIMBS / 2];
  for (const [i, limb] of limbs.entries()) limb.slot = next[best[1][i]]++;
  return limbs;
};

/** Eyes, a nose, a muzzle, a screen or a button on the front: that is sewn flat on the body. */
const onFront = (p, { x = 60, y = 52, mouth = y + 13 }) => {
  if (p.type === TYPES.limb || p.at[2] < 12) return false;
  const [wide, high] = eggOf(p);
  const covers = (px, py) => Math.abs(p.at[0] - px) < wide + 1 && Math.abs(p.at[1] - py) < high + 1;
  return covers(x, y) || covers(x, mouth || y) || Math.abs(p.at[0] - x) < 10;
};

/**
 * What is hard on somebody soft, as [place, how wide]: the eyes, the mouth, and noses, bows, glasses and buttons.
 * A finger moves them, but never bends them.
 */
const hardOn = (character, solid, trunk, of) => {
  const { x, y, gap, size, one, mouth } = placed(character.face);
  const skin = (px, py) => {
    let z = 60;
    for (let i = 0; i < 30 && nearest(solid, [px, py, z]) > 0.3; i++)
      z -= Math.max(0.3, nearest(solid, [px, py, z]) * 0.8);
    return [px, py, z];
  };
  const eyes = (one ? [0] : [-gap, gap]).map((side) => [skin(x + side, y), 11 * size]);
  const face = mouth ? [...eyes, [skin(x, mouth), 8]] : eyes;
  const sewn = solid
    .filter((p) => !trunk.includes(p) && !of(p) && Math.max(...eggOf(p)) < 24)
    .map((p) => [middleOf(p), Math.min(16, p.type === TYPES.limb ? bulkWide(p) : Math.max(...eggOf(p))) + 1]);
  // What sits under the face already goes along with it.
  const apart = sewn.filter(([at]) => face.every(([eye, wide]) => length(add(at, eye, -1)) > wide * 0.6));
  return [...apart.sort((a, b) => b[1] - a[1]).slice(0, HARD - face.length), ...face];
};

const rigOf = (character) => {
  const all = spread(character.parts);
  const solid = all.filter((p) => p.op === 0);
  const trunk = trunkOf(solid);
  const loose = solid.filter(
    (p) =>
      p.as !== 'body' &&
      !trunk.includes(p) &&
      (p.as || (!onFront(p, character.face) && Math.max(...pointsOf(p).map((at) => nearest(trunk, at))) > OUT)),
  );
  const own = (limb) => limb.long > 7.5 || limb.kind === 'foot' || limb.kind === 'ear' || limb.parts.some((p) => p.as);
  const limbs = seat(fewer(gather(loose, trunk).filter((g) => own(limbOf(g, trunk)))).map((g) => limbOf(g, trunk)));
  const of = all.map((p) => 1 + (limbs.find((limb) => limb.parts.includes(p))?.slot ?? -1));
  const points = solid.flatMap((p) =>
    pointsOf(p).flatMap((at) =>
      [-1, 1].map((k) => at.map((v) => v + k * (p.fur * 0.8 + (p.type === TYPES.limb ? p.end : 0)))),
    ),
  );
  const low = [0, 1, 2].map((i) => Math.min(...points.map((p) => p[i])));
  const high = [0, 1, 2].map((i) => Math.max(...points.map((p) => p[i])));
  const hard = hardOn(character, solid, trunk, (p) => of[all.indexOf(p)]);
  // How far from its place a part can still give something its colour.
  const reach = all.map((p) => {
    const own = p.type === TYPES.limb ? length(add(p.size, p.at, -1)) + Math.max(p.extra, p.end) : length(sizeOf(p));
    return own + p.fur * 1.2 + p.k + 4;
  });
  return { limbs, of, reach, hard, low, high, far: (at) => nearest(solid, at) };
};

const rigs = new WeakMap();
/**
 * The body of a character, worked out once: its limbs, which limb each part belongs to (0 is the body), the
 * room it takes, and how far any point is from it.
 */
export const rigFor = (character) => {
  if (!rigs.has(character)) rigs.set(character, rigOf(character));
  return rigs.get(character);
};
