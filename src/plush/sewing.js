// Gives a character its skin (mesh.js), a little at a time.
import { mesher } from './mesh.js';
import { rigFor } from './rig.js';
import { shapesOf } from './shade.js';
import { LISTS } from './shaders.js';
import { MATERIALS, MOST_COLORS, MOST_PARTS, quaternion, spread, TYPES } from './shapes.js';

/** A character as rows of numbers, for `mesher`. */
export const pattern = (character, cell, care) => {
  const { limbs, of } = rigFor(character);
  const inks = ['c', 'd'];
  const stuffs = [];
  const parts = spread(character.parts).map((p, i) => {
    if (!inks.includes(p.c)) inks.push(p.c);
    const stuff = inks.indexOf(p.c) + 16 * MATERIALS.indexOf(p.mat);
    if (!stuffs.includes(stuff)) stuffs.push(stuff);
    const turn = p.type === TYPES.limb ? [0, 0, 0, 1] : quaternion(p.spin);
    return [p.type, ...p.at, ...p.size, p.extra, p.end ?? 0, ...turn, p.k, p.fur, stuffs.indexOf(stuff), p.op, of[i]];
  });
  if (parts.length > MOST_PARTS) throw new Error(`${parts.length} parts, at most ${MOST_PARTS}`);
  if (inks.length > MOST_COLORS) throw new Error(`${inks.length} colours, at most ${MOST_COLORS}`);
  const joints = limbs.map(({ slot, root, way, long, soft }) => ({ slot, root, way, long, soft }));
  return { parts, limbs: joints, cell, care, stuffs, inks };
};

/** What the shaders ask about the parts of a pattern: LISTS lists of four numbers for each. */
const listsOf = ({ parts, stuffs }, ragged) => {
  const all = new Float32Array(LISTS * MOST_PARTS * 4);
  for (const [i, row] of parts.entries()) {
    const [type, x, y, z, sx, sy, sz, extra, end, qx, qy, qz, qw, , fur, stuff, op] = row;
    all.set([x, y, z, type], i * 4);
    all.set([sx, sy, sz, extra], (MOST_PARTS + i) * 4);
    all.set(type === TYPES.limb ? [end, 0, 0, 0] : [qx, qy, qz, qw], (MOST_PARTS * 2 + i) * 4);
    all.set([stuffs[stuff], op === 2 ? 1 : 0, fur, ragged[i]], (MOST_PARTS * 3 + i) * 4);
  }
  return all;
};

// Sewing takes 10 to 50 milliseconds, on a phone several times that. So helpers do it beside the page, where the browser
// lets them; elsewhere it happens on the page, a slice at a time.
const sew = mesher();
const HELPERS = 4;
const SILENCE = 3000; // nobody waits longer than this for a helper, in milliseconds
const IDLE = 10_000; // and without work they go home
const SLICE = 8; // so long the page sews at most before it does something else
const PAUSE = 50;
// `mesher` needs nothing from outside itself, so its text is a whole program.
const program = () => `const sew=(${mesher})();onmessage=({data:[id,rows]})=>{const work=sew(rows);let step;
do step=work.next();while(!step.done);postMessage([id,step.value],[step.value.net,step.value.hairs,step.value.order.buffer])}`;

let helpers; // nobody was asked yet; an empty list when there are none here
let watch; // the timer that gives up on them, while they are at something
let home; // the timer that sends them there
let ids = 0;
const orders = new Map(); // number -> what is being sewn

const dismiss = () => {
  clearTimeout(watch);
  for (const { worker } of helpers ?? []) worker.terminate();
  helpers = [];
};
/** Waits for the next word of a helper, but not for ever. */
const listen = () => {
  clearTimeout(watch);
  if (helpers.some(({ busy }) => busy)) watch = setTimeout(sewWithout, SILENCE);
};
/** Gives everybody who has nothing to do an order that nobody is at: first the ones somebody waits for. */
const handOut = () => {
  for (const helper of helpers ?? []) {
    if (helper.busy) continue;
    const [id, one] = nextOf([...orders].filter(([, one]) => !one.taken)) ?? [];
    if (!one) return;
    helper.busy = one.taken = true;
    helper.worker.postMessage([id, one.rows]);
    listen();
  }
};
/** There are no helpers after all. */
const sewWithout = () => {
  dismiss();
  sewHere();
};
const helperAt = (url) => {
  const helper = { worker: new Worker(url), busy: false };
  helper.worker.onmessage = ({ data: [id, made] }) => {
    helper.busy = false;
    URL.revokeObjectURL(url);
    listen();
    handOut();
    orders.get(id)?.finish(made);
  };
  // A page may forbid them, and says so only afterwards.
  helper.worker.onerror = (event) => {
    event.preventDefault();
    sewWithout();
  };
  return helper;
};
/** Gets the helpers in before there is anything to do, because that takes a moment too. */
export const getHelp = () => {
  if (helpers) return;
  helpers = [];
  try {
    const url = URL.createObjectURL(new Blob([program()], { type: 'text/javascript' }));
    const many = Math.min(HELPERS, Math.max(1, (navigator.hardwareConcurrency ?? 2) >> 1));
    for (let i = 0; i < many; i++) helpers.push(helperAt(url));
  } catch {
    dismiss();
  }
};
const goHome = () => {
  dismiss();
  helpers = undefined;
};

/**
 * Orders the net of a character. `done` gets it, now or later: from a helper, or from `goOn`. Whoever is `urgent` has
 * no net at all yet, the others only a lighter one.
 */
export const order = (character, cell, care, { urgent, done }) => {
  getHelp();
  clearTimeout(home);
  const { inks, ...rows } = pattern(character, cell, care);
  const id = ++ids;
  const one = {
    rows,
    urgent,
    finish: ({ net, hairs, order, many, parts }) => {
      if (!orders.delete(id)) return;
      if (!orders.size && helpers.length) home = setTimeout(goHome, IDLE);
      const lists = listsOf(
        rows,
        parts.map(({ rough }) => rough),
      );
      done({ knots: net, hairs, order, many, lists, inks, shapes: shapesOf(parts) });
    },
  };
  orders.set(id, one);
  handOut();
  if (!helpers.length) sewHere();
  return one;
};
/** Sews an order here on the page for so many milliseconds, unless there are helpers and there is time. */
export const goOn = (one, long) => {
  if (helpers?.length && long < Infinity) return;
  const now = performance.now();
  one.steps ??= sew(one.rows);
  let step;
  do step = one.steps.next();
  while (!step.done && performance.now() - now < long);
  if (step.done) one.finish(step.value);
};

/** Who comes next: somebody who has no net at all, then whoever could have a finer one. */
const nextOf = (all) => all.find(([, { urgent }]) => urgent) ?? all[0];

// Without helpers the page sews whenever it has nothing better to do; it has while somebody scrolls.
const rest = (then) =>
  typeof requestIdleCallback === 'function'
    ? requestIdleCallback((free) => then(free.timeRemaining()))
    : setTimeout(then, PAUSE, SLICE / 2);
let here = false; // whether that is so already
const sewHere = () => {
  if (here || !orders.size) return;
  here = true;
  rest((free) => {
    here = false;
    const [, one] = nextOf([...orders]) ?? [];
    if (one && free > 1) goOn(one, Math.min(free, SLICE));
    sewHere();
  });
};
