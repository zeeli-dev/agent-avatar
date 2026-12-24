// How a head turns, a face melts and a body gives way, without a page: the springs step by hand.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTERS } from '../src/characters/index.js';
import { Life } from '../src/core/life.js';

const born = (calm = false) => {
  const root = {
    style: { setProperty() {} },
    dataset: {},
    toggleAttribute() {},
    getBoundingClientRect: () => ({ left: 100, top: 100, width: 100, height: 100 }),
  };
  const life = new Life(root, { style: {} });
  life.dress(CHARACTERS.fuzz);
  life.feel('idle');
  life.visible = true;
  life.calm = calm;
  run(life, 1);
  return life;
};
// Runs up to `seconds`, and returns how long it took to come to rest.
const run = (life, seconds) => {
  for (let t = 0; t < seconds; t += 1 / 60) if (!life.advance(1 / 60, performance.now())) return t;
  return Number.POSITIVE_INFINITY;
};
const near = (a, b, by = 0.03) => assert.ok(Math.abs(a - b) <= by, `${a} is not near ${b}`);

test('the head turns to a point on the page and comes back', () => {
  const life = born();
  life.lookAt(260, 150);
  assert.ok(run(life, 3) < 2);
  near(life.turn.at, 1);
  near(life.nod.at, 0);
  assert.ok(life.gaze[0] > 2);
  life.lookAhead();
  run(life, 3);
  near(life.turn.at, 0);
  near(life.gaze[0], 0);
});

test('far away, the eyes go all the way and the head only some of it', () => {
  const life = born();
  life.lookAt(1400, 150);
  run(life, 3);
  assert.ok(life.turn.at < 0.6 && life.turn.at > 0.3);
  assert.ok(life.gaze[0] > 2.5);
});

test('it overshoots a little, so it looks soft', () => {
  const life = born();
  life.look(1, 0);
  let most = 0;
  for (let i = 0; i < 120; i++) {
    life.advance(1 / 60, 0);
    most = Math.max(most, life.turn.at);
  }
  assert.ok(most > 1.02 && most < 1.4, `${most}`);
});

test('a press squashes it for as long as it lasts', () => {
  const life = born();
  life.squeeze(1);
  run(life, 3);
  near(life.press.at, 1);
  life.squeeze(0);
  run(life, 3);
  near(life.press.at, 0);
});

test('one face melts into the next instead of jumping', () => {
  const life = born();
  const before = life.face.open;
  life.feel('done');
  life.advance(1 / 60, 0);
  assert.ok(life.face.open > before && life.face.open < 0.5, `${life.face.open}`);
  assert.ok(run(life, 3) < 1.5);
  near(life.face.open, 1);
  near(life.face.left, 0);
});

test('for people who want less motion it stands still, with the right face', () => {
  const life = born(true);
  life.look(1, 1);
  life.feel('error');
  assert.equal(life.advance(1 / 60, 0), false);
  assert.equal(life.turn.at, 0);
  assert.ok(life.face.bend < 0);
});
