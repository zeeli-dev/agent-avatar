// Static checks for every character: who it is, what it is sewn from, and that its face sits on it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTERS, SETS, VARIANTS } from '../src/characters/index.js';
import { COLORS } from '../src/core/colors.js';
import { STATES } from '../src/core/parts.js';
import { Faces, mood } from '../src/plush/face.js';
import { MATERIALS, MOST_COLORS, MOST_PARTS, pack } from '../src/plush/shapes.js';

const all = Object.values(CHARACTERS);
const MOTIONS = ['hop', 'waddle', 'heavy', 'rock', 'wobble', 'float', 'flutter', 'stiff'];
const HEX = /^#[0-9a-f]{6}$/;

test('registry is consistent', () => {
  assert.deepEqual(VARIANTS, Object.keys(CHARACTERS));
  const setIds = SETS.map((s) => s.id);
  for (const [name, c] of Object.entries(CHARACTERS)) {
    assert.equal(c.name, name);
    assert.ok(setIds.includes(c.set), `${name}: unknown set ${c.set}`);
  }
  for (const id of setIds) assert.ok(all.filter((c) => c.set === id).length >= 3, `${id} is too small`);
});

test('the palette is light, main and deep of every colour', () => {
  for (const ramp of Object.values(COLORS)) assert.equal(ramp.filter((hex) => HEX.test(hex)).length, 3);
});

test('no two characters are sewn from the same pattern', () => {
  const patterns = all.map((c) => JSON.stringify(c.parts));
  assert.equal(new Set(patterns).size, patterns.length);
});

for (const c of all) {
  test(c.name, () => {
    for (const key of ['title', 'description']) assert.ok(c[key], `missing ${key}`);
    assert.ok(COLORS[c.color], `colour ${c.color}`);
    assert.ok(COLORS[c.accent] || HEX.test(c.accent), `accent ${c.accent}`);
    assert.ok(MOTIONS.includes(c.motion), `motion ${c.motion}`);

    const packed = pack(c.parts);
    assert.ok(packed.count <= MOST_PARTS && packed.inks.length <= MOST_COLORS);
    for (const list of [packed.at, packed.size, packed.spin, packed.more])
      assert.ok(list.every(Number.isFinite), 'a number is missing');
    for (const ink of packed.inks.slice(2)) assert.ok(COLORS[ink] || HEX.test(ink), `colour ${ink}`);

    // Everybody has something to touch: a toy of bare material looks like plastic.
    const parts = c.parts.flat(3);
    for (const part of parts) assert.ok(MATERIALS.includes(part.mat), `material ${part.mat}`);
    assert.ok(parts.filter((part) => part.mat === 'smooth').length < parts.length / 2, 'mostly smooth');

    const { x = 60, y = 52, gap = 16, one, mouth = y + 13 } = c.face;
    for (const eye of one ? [x] : [x - gap, x + gap]) assert.ok(eye > 20 && eye < 100 && y > 15 && y < 95, 'eyes');
    assert.ok(mouth === false || (mouth > y && mouth < 105), 'the mouth is under the eyes');
  });
}

test('every state has its own face, and every number of it is there', () => {
  const faces = STATES.map((state) => JSON.stringify(mood(state)));
  assert.equal(new Set(faces).size, STATES.length);
  for (const c of all) {
    const face = new Faces();
    face.wear(mood('attention'));
    const numbers = Object.values(face.numbers({}, c.face, c.color)).flatMap((list) => [...list]);
    assert.ok(numbers.length > 20, c.name);
    assert.ok(numbers.every(Number.isFinite), c.name);
  }
});
