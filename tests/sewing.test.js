// What the graphics chip gets of every character: nets without holes, small enough for a phone, sewn a little at a time.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTERS } from '../src/characters/index.js';
import { mesher } from '../src/plush/mesh.js';
import { cellFor, GRADES } from '../src/plush/nets.js';
import { order, pattern } from '../src/plush/sewing.js';

// Bytes of a knot, and what is in there: three short numbers for the place, and the limb.
const KNOT = 40;
const LIMB = 26;
const BODY = 8;
// Triangles at most, for a picture of a small avatar, a bigger one and a big one.
const TRIANGLES = [2_800, 6_000, 19_000];
const sew = mesher();

const sewn = (character, care) => {
  const work = sew(pattern(character, cellFor(character, care), care));
  let steps = 0;
  let step = work.next();
  for (; !step.done; step = work.next()) steps++;
  return { ...step.value, steps };
};

for (const [grade, care] of GRADES.entries())
  test(`every net for pictures up to ${care.upTo} pixels is whole and light`, () => {
    for (const character of Object.values(CHARACTERS)) {
      const { net, order, many, steps } = sewn(character, care);
      const { name } = character;
      const places = new Int16Array(net);
      const bytes = new Uint8Array(net);
      const total = net.byteLength / KNOT;
      assert.ok(many / 3 > 200 && many / 3 <= TRIANGLES[grade], `${name}: ${many / 3} triangles`);
      assert.ok(total <= 65_535 && order.every((n) => n < total), `${name}: a knot that is not there`);
      assert.ok(steps > 20, `${name}: sewn in ${steps} steps`);
      // Both orders draw the same triangles.
      assert.deepEqual(order.slice(0, many).sort(), order.slice(many, many * 2).sort(), name);
      // A closed net has a neighbour at every edge, which goes along it the other way.
      const place = (n) => [0, 1, 2].map((i) => places[(n * KNOT) / 2 + i]).join();
      const edges = new Map();
      for (let i = 0; i < many; i += 3) {
        if (bytes[order[i] * KNOT + LIMB] !== BODY) continue;
        const corners = [0, 1, 2].map((j) => place(order[i + j]));
        for (let j = 0; j < 3; j++) {
          const [a, b] = [corners[j], corners[(j + 1) % 3]];
          if (a === b) continue;
          const [edge, way] = a < b ? [`${a} ${b}`, 1] : [`${b} ${a}`, -1];
          edges.set(edge, (edges.get(edge) ?? 0) + way);
        }
      }
      const open = [...edges.values()].filter((sum) => sum).length;
      assert.equal(open, 0, `${name}: ${open} open edges`);
    }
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
  assert.throws(() => order({ ...CHARACTERS.mochi, parts }, 4, { loose: 4, rough: 8 }), /41 parts, at most 40/);
});
