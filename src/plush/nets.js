// The nets of triangles on the graphics chip: one for each character and size of picture, sewn once and kept, and
// those of the floor. Everybody who looks the same shares one.
import { goOn, order } from './sewing.js';
import { spread, TYPES } from './shapes.js';

// How fine a net is, for pictures up to so many pixels: the lattice it is laid over, how far it may be from the skin
// where that is round, and how big a triangle may be where two colours meet. In units. And how many
// hairs are there, drawn one by one: a small picture has no pixels for them.
export const GRADES = [
  { upTo: 150, cell: 2.6, loose: 1.5, rough: 5.2, hairs: 7000 },
  { upTo: 300, cell: 1.9, loose: 1.2, rough: 3.9, hairs: 22_000 },
  { upTo: Infinity, cell: 1.9, loose: 0.7, rough: 2, hairs: 70_000 },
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
/** Hands knots and the order of their triangles over to the graphics chip. Without any order each is a hair. */
export const netOf = (gl, knots, order) => {
  const net = gl.createVertexArray();
  gl.bindVertexArray(net);
  const buffers = [buffer(gl, gl.ARRAY_BUFFER, knots)];
  if (order) buffers.push(buffer(gl, gl.ELEMENT_ARRAY_BUFFER, order));
  let at = 0;
  for (const [i, [many, kind, share]] of KNOTS(gl).entries()) {
    gl.enableVertexAttribArray(i);
    if (share === undefined) gl.vertexAttribIPointer(i, many, kind, WIDE, at);
    else gl.vertexAttribPointer(i, many, kind, share, WIDE, at);
    if (!order) gl.vertexAttribDivisor(i, 1);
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

/**
 * Everybody who is sewn, as long as the graphics chip does not forget them. `better` is called when pictures that were
 * drawn from a lighter net than they should can be drawn anew.
 */
export const wardrobe = (gl, better) => {
  const sewn = new Map(); // name and grade -> its net
  const orders = new Map(); // the same -> who is being sewn
  const wished = new Map(); // the same -> somebody who is waited for, but not ordered yet
  const nameOf = (character, grade) => `${character.name} ${grade}`;

  const forget = (name) => {
    const { net, buffers, hairs, parts } = sewn.get(name);
    for (const one of [net, hairs?.net]) gl.deleteVertexArray(one ?? null);
    for (const one of [parts, ...buffers, ...(hairs?.buffers ?? [])]) gl.deleteBuffer(one);
    sewn.delete(name);
  };
  const keep = (name, urgent, { knots, hairs, order, many, lists, inks, shapes }) => {
    orders.delete(name);
    if (sewn.has(name)) return;
    const under = order.length - 2 * many;
    const coat = hairs.byteLength ? { ...netOf(gl, hairs), many: hairs.byteLength / WIDE } : undefined;
    sewn.set(name, { ...netOf(gl, knots, order), hairs: coat, many, under, parts: partsOf(gl, lists), inks, shapes });
    if (sewn.size > KEPT) forget(sewn.keys().next().value);
    if (!urgent) better();
  };
  const ask = (character, grade, urgent) => {
    const name = nameOf(character, grade);
    wished.delete(name);
    if (!orders.has(name)) {
      const care = GRADES[grade];
      const done = (made) => keep(name, urgent, made);
      orders.set(name, order(character, cellFor(character, care), care, { urgent, done }));
    }
    return orders.get(name);
  };
  /** The best there is for a grade: the right one, else a finer one, else a lighter one. */
  const nearest = (character, grade) => [grade, 2, 1, 0].find((one) => sewn.has(nameOf(character, one)));

  /** Whether somebody is sewn, in whatever size. Whoever is not is wished for. */
  const has = (character) => {
    if (nearest(character, 0) !== undefined) return true;
    const name = nameOf(character, 0);
    if (!orders.has(name)) wished.set(name, character);
    return false;
  };
  /** Orders those who are wished for, as many as there is time for; writing one down takes a moment too. */
  const hurry = () => {
    const from = performance.now();
    for (const character of wished.values()) {
      if (performance.now() - from > SLICE / 4) break;
      ask(character, 0, true);
    }
  };
  /**
   * Gets on with somebody for one slice, and with ordering the others. Returns whether that one is there. The lightest
   * net comes first, whatever size it is for: it takes a fraction of the time, and a finer one follows (see `get`).
   */
  const meet = (character) => {
    if (nearest(character, 0) !== undefined) return true;
    const name = nameOf(character, 0);
    if (orders.has(name)) goOn(orders.get(name), SLICE);
    else ask(character, 0, true);
    hurry();
    return sewn.has(name);
  };
  /** Somebody's net. Without the right one there may be a finer or a lighter one; else it is sewn at once. */
  const get = (character, size) => {
    const grade = gradeOf(size);
    if (nearest(character, 0) === undefined) goOn(ask(character, 0, true), Infinity);
    const there = nearest(character, grade);
    if (there !== grade) ask(character, grade, false);
    const name = nameOf(character, there);
    const net = sewn.get(name);
    // Those who were not seen for longest are the first to go.
    sewn.delete(name);
    sewn.set(name, net);
    return net;
  };
  return { has, hurry, meet, get };
};
