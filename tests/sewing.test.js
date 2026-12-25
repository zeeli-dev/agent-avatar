// What the graphics chip gets of every character: nets without holes, small enough for a phone, sewn a little at a time.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTERS } from '../src/characters/index.js';
import { mesher } from '../src/plush/mesh.js';
import { cellFor, GRADES } from '../src/plush/nets.js';
import { pattern } from '../src/plush/sewing.js';

// Bytes of a knot, and what is in there: three short numbers for the place, and the limb.
const KNOT = 40;
const LIMB = 28;
const BODY = 8;
// Triangles at most, from the net of the smallest pictures to that of the biggest.
const TRIANGLES = [6_000, 7_000, 14_000];
const sew = mesher();

const sewn = (character, care) => {
  const work = sew(pattern(character, cellFor(character, care), care));
  let steps = 0;
  let step = work.next();
  for (; !step.done; step = work.next()) steps++;
  return { ...step.value, steps };
};

/** The edges of the body that have no neighbour on their other side, which goes along them the other way. */
const openEdges = ({ net, order, many }) => {
  const places = new Int16Array(net);
  const bytes = new Uint8Array(net);
  const place = (n) => [0, 1, 2].map((i) => places[(n * KNOT) / 2 + i]).join();
  const edges = new Map();
  const along = (a, b) => {
    if (a === b) return;
    const [edge, way] = a < b ? [`${a} ${b}`, 1] : [`${b} ${a}`, -1];
    edges.set(edge, (edges.get(edge) ?? 0) + way);
  };
  for (let i = 0; i < many; i += 3) {
    if (bytes[order[i] * KNOT + LIMB] !== BODY) continue;
    const [a, b, c] = [place(order[i]), place(order[i + 1]), place(order[i + 2])];
    along(a, b);
    along(b, c);
    along(c, a);
  }
  return [...edges.values()].filter((sum) => sum).length;
};

for (const [grade, care] of GRADES.entries())
  test(`every net for pictures up to ${care.upTo} pixels is whole and light`, () => {
    for (const character of Object.values(CHARACTERS)) {
      const made = sewn(character, care);
      const { net, order, many, steps } = made;
      const { name } = character;
      const total = net.byteLength / KNOT;
      assert.ok(many / 3 > 200 && many / 3 <= TRIANGLES[grade], `${name}: ${many / 3} triangles`);
      assert.ok(total <= 65_535 && order.every((n) => n < total), `${name}: a knot that is not there`);
      assert.ok(steps > 20, `${name}: sewn in ${steps} steps`);
      // Both orders draw the same triangles.
      assert.deepEqual(order.slice(0, many).sort(), order.slice(many, many * 2).sort(), name);
      assert.equal(openEdges(made), 0, `${name}: open edges`);
    }
  });

test('hairs grow only where there is fur, and are spread evenly however many are drawn', () => {
  const hairs = (name) => new Int16Array(sewn(CHARACTERS[name], GRADES[0]).hairs);
  const all = hairs('teddy');
  const many = all.length / (KNOT / 2);
  assert.ok(many > GRADES[0].hairs / 2 && many <= GRADES[0].hairs, `${many} hairs`);
  // The middle of the first tenth is that of all of them.
  const middle = (upTo, i) => {
    let sum = 0;
    for (let n = 0; n < upTo; n++) sum += all[n * (KNOT / 2) + i] / 200;
    return sum / upTo;
  };
  for (const i of [0, 1, 2]) assert.ok(Math.abs(middle(many / 10, i) - middle(many, i)) < 1.5, `axis ${i}`);
  for (let n = 0; n < many; n++) assert.ok(all[n * (KNOT / 2) + 3] >= 0.4 * 200, 'a hair without a length');
  // Telly is knitted, but for the balls on its antennas and a few details.
  assert.ok(hairs('telly').length < all.length, 'hair on something knitted');
});

test('what sews runs from its text alone, as it does in a worker', () => {
  const again = new Function(`return (${mesher})()`)();
  const rows = pattern(CHARACTERS.mochi, cellFor(CHARACTERS.mochi, GRADES[0]), GRADES[0]);
  let there = again(rows);
  let step;
  do step = there.next();
  while (!step.done);
  there = step.value;
  const here = sewn(CHARACTERS.mochi, GRADES[0]);
  assert.deepEqual(there.order, here.order);
  assert.deepEqual(new Uint8Array(there.net), new Uint8Array(here.net));
});

test('a character with too much on it says so', () => {
  const parts = Array.from({ length: 41 }, () => CHARACTERS.mochi.parts[0]);
  assert.throws(() => pattern({ ...CHARACTERS.mochi, parts }), /41 parts, at most 40/);
});
