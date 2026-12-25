// The nets of triangles on the graphics chip: one for each character and size of picture, sewn once and kept, and
// those of the floor. Everybody who looks the same shares one.
import { goOn, order } from './sewing.js';
import { spread, TYPES } from './shapes.js';

// How fine a net is, for pictures up to so many pixels: the lattice it is laid over, how far it may be from the skin
// where that is round, and how big a triangle may be where two colours meet. In units.
export const GRADES = [
  { upTo: 96, cell: 4, loose: 4, rough: 8 },
  { upTo: 150, cell: 2.6, loose: 1.5, rough: 5.2 },
  { upTo: 300, cell: 1.9, loose: 1.2, rough: 3.9 },
  { upTo: Infinity, cell: 1.9, loose: 0.7, rough: 2 },
];
const gradeOf = (size) => GRADES.findIndex(({ upTo }) => size < upTo || upTo === Infinity);
const thinOf = ({ type, size, extra, end }) => {
  if (type === TYPES.limb) return Math.min(extra, end);
  return type === TYPES.ring || type === TYPES.star || type === TYPES.heart ? size[1] : Math.min(...size);
};
/** Something thin falls through a wide lattice. */
export const cellFor = ({ parts }, { cell }) => {
  const solid = spread(parts).filter((p) => !p.op);
  return Math.min(cell, Math.max(1.9, 1.3 * Math.min(...solid.map(thinOf))));
};

const SLICE = 8; // how long one slice of sewing may take, in milliseconds
// All of them, in every size. Only a page that makes up characters of its own gets here.
const KEPT = 300;

// What a knot is made of, see mesh.js: how many numbers of which kind, and whether they are parts of one.
const KNOTS = (gl) => [
  [4, gl.SHORT, false],
  [4, gl.SHORT, true],
  [4, gl.UNSIGNED_BYTE, true],
  [4, gl.UNSIGNED_BYTE, true],
  [4, gl.UNSIGNED_BYTE],
  [4, gl.UNSIGNED_BYTE],
  [4, gl.UNSIGNED_BYTE, true],
  [4, gl.UNSIGNED_BYTE, true],
];
const WIDE = 40; // bytes of a knot

const buffer = (gl, kind, data) => {
  const made = gl.createBuffer();
  gl.bindBuffer(kind, made);
  gl.bufferData(kind, data, gl.STATIC_DRAW);
  return made;
};
/** Hands knots and the order of their triangles over to the graphics chip. */
export const netOf = (gl, knots, order) => {
  const net = gl.createVertexArray();
  gl.bindVertexArray(net);
  const buffers = [buffer(gl, gl.ARRAY_BUFFER, knots), buffer(gl, gl.ELEMENT_ARRAY_BUFFER, order)];
  let at = 0;
  for (const [i, [many, kind, share]] of KNOTS(gl).entries()) {
    gl.enableVertexAttribArray(i);
    if (share === undefined) gl.vertexAttribIPointer(i, many, kind, WIDE, at);
    else gl.vertexAttribPointer(i, many, kind, share, WIDE, at);
    at += kind === gl.SHORT ? 8 : 4;
  }
  gl.bindVertexArray(null);
  return { net, buffers };
};

/** Hands over what the parts are like, which decides at every pixel near a seam whose side it is on. */
export const partsOf = (gl, lists) => buffer(gl, gl.UNIFORM_BUFFER, lists);

/** The floor, so many squares each way. Its knots are only numbers: the program knows where they are. */
export const floorOf = (gl, across) => {
  const squares = Array.from({ length: across * across }, (_, i) => i + Math.floor(i / across));
  // Cut one way and the other in turn, or the shadow gets streaks along the cuts.
  const order = squares.flatMap((n) => {
    const [a, b, c, d] = [n, n + 1, n + across + 2, n + across + 1];
    return n % 2 ? [a, b, c, a, c, d] : [a, b, d, b, c, d];
  });
  const net = gl.createVertexArray();
  gl.bindVertexArray(net);
  buffer(gl, gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(order));
  gl.bindVertexArray(null);
  return { net, across, many: order.length };
};

/** Everybody who is sewn, as long as the graphics chip does not forget them. */
export const wardrobe = (gl) => {
  const sewn = new Map(); // name and grade -> its net
  const orders = new Map(); // the same -> who is being sewn
  const wished = new Map(); // the same -> somebody who is waited for, but not ordered yet
  const nameOf = (character, grade) => `${character.name} ${grade}`;

  const forget = (name) => {
    const { net, buffers, parts } = sewn.get(name);
    gl.deleteBuffer(parts);
    gl.deleteVertexArray(net);
    for (const one of buffers) gl.deleteBuffer(one);
    sewn.delete(name);
  };
  const keep = (name, { knots, order, many, lists, inks, shapes }) => {
    orders.delete(name);
    if (sewn.has(name)) return;
    sewn.set(name, {
      ...netOf(gl, knots, order),
      many,
      under: order.length - 2 * many,
      parts: partsOf(gl, lists),
      inks,
      shapes,
    });
    if (sewn.size > KEPT) forget(sewn.keys().next().value);
  };
  const ask = (character, grade) => {
    const name = nameOf(character, grade);
    wished.delete(name);
    if (!orders.has(name))
      orders.set(
        name,
        order(character, cellFor(character, GRADES[grade]), GRADES[grade], (made) => keep(name, made)),
      );
    return orders.get(name);
  };

  /** Whether somebody is sewn for pictures of a size. Whoever is not is wished for. */
  const has = (character, size) => {
    const grade = gradeOf(size);
    const name = nameOf(character, grade);
    if (sewn.has(name)) return true;
    if (!orders.has(name)) wished.set(name, [character, grade]);
    return false;
  };
  /** Gets on with somebody for one slice, and with ordering the others. Returns whether that one is there. */
  const meet = (character, size) => {
    const from = performance.now();
    const grade = gradeOf(size);
    const name = nameOf(character, grade);
    if (sewn.has(name)) return true;
    if (orders.has(name)) goOn(orders.get(name), SLICE);
    else ask(character, grade);
    for (const other of wished.values()) {
      if (performance.now() - from > SLICE / 4) break;
      ask(...other);
    }
    return sewn.has(name);
  };
  /** Somebody's net. Without the right one there may be a finer or a lighter one; else it is sewn at once. */
  const get = (character, size) => {
    const grade = gradeOf(size);
    const there = [grade, 3, 2, 1, 0].find((one) => sewn.has(nameOf(character, one)));
    if (there === undefined) goOn(ask(character, grade), Infinity);
    else if (there !== grade) ask(character, grade);
    const name = nameOf(character, there ?? grade);
    const net = sewn.get(name);
    // Those who were not seen for longest are the first to go.
    sewn.delete(name);
    sewn.set(name, net);
    return net;
  };
  return { has, meet, get };
};
