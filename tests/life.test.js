// How a toy moves, without a page: its springs step by hand.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTERS } from '../src/characters/index.js';
import { Life } from '../src/core/life.js';
import { rest } from '../src/plush/motion.js';

const born = ({ calm = false, name = 'teddy', width = 28 } = {}) => {
  const root = {
    style: { setProperty() {} },
    dataset: {},
    toggleAttribute() {},
    getBoundingClientRect: () => ({ left: 100, top: 100, width: 100, height: 100 }),
  };
  const life = new Life(root, { style: {} });
  life.dress(CHARACTERS[name]);
  life.feel('idle');
  life.resize(width);
  life.visible = true;
  life.calm = calm;
  run(life, 1);
  return life;
};
// Runs up to `seconds`, and returns how long it took to come to rest.
const run = (life, seconds, each = () => {}) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    if (!life.advance(1 / 60, performance.now())) return t;
    each(t);
  }
  return Number.POSITIVE_INFINITY;
};
const near = (a, b, by = 0.03) => assert.ok(Math.abs(a - b) <= by, `${a} is not near ${b}`);
const yaw = (life) => life.body.head[1].at;

test('the head turns to a point on the page and comes back', () => {
  const life = born();
  const before = yaw(life);
  life.lookAt(260, 150);
  assert.ok(run(life, 4) < 3);
  assert.ok(yaw(life) - before > 0.35);
  assert.ok(life.gaze[0] > 2);
  life.lookAhead();
  run(life, 4);
  near(yaw(life), before);
  near(life.gaze[0], 0);
});

test('the eyes go first, then the head, then the body', () => {
  const life = born();
  const parts = () => [life.gaze[0], yaw(life), life.body.body[1].at];
  const from = parts();
  const way = [];
  life.look(1, 0);
  run(life, 4, () => way.push(parts()));
  const to = parts();
  const half = [0, 1, 2].map((i) => way.findIndex((now) => (now[i] - from[i]) / (to[i] - from[i]) > 0.5));
  assert.ok(half[0] < half[1] && half[1] < half[2], `${half}`);
});

test('far away, the eyes go all the way and the head only some of it', () => {
  const [close, far] = [born(), born()];
  close.lookAt(260, 150);
  far.lookAt(1400, 150);
  for (const life of [close, far]) run(life, 4);
  assert.ok(yaw(far) < yaw(close) * 0.6 && yaw(far) > yaw(close) * 0.3);
  assert.ok(far.gaze[0] > 2.5);
});

test('a finger dents it where it is, tips it away, and it comes back', () => {
  const life = born();
  const before = life.body.body[2].at;
  life.touch(true, 175, 130);
  run(life, 2);
  assert.ok(life.body.poke.at > 3, `${life.body.poke.at}`);
  assert.ok(life.body.poke.place[0] > 60, 'on the side that was touched');
  assert.ok(life.body.body[2].at < before - 0.02, 'leans away from it');
  life.touch(false);
  assert.ok(run(life, 5) < 5);
  near(life.body.poke.at, 0, 0.05);
});

// Stuffing gives a little. More than that and a toy looks like a drawing that is stretched.
test('nobody is ever squashed by more than a few percent, and everybody comes to rest', () => {
  for (const name of Object.keys(CHARACTERS)) {
    const life = born({ name });
    let most = 0;
    let top = 0;
    const watch = () => {
      const { uSink, uMoved } = life.body.pose(285);
      most = Math.max(most, Math.abs(uSink[0]) / uSink[3]);
      top = Math.max(top, life.body.lift.at);
      assert.ok(uMoved.every(Number.isFinite), name);
    };
    life.body.jump();
    assert.ok(run(life, 6, watch) < 5, `${name} does not come to rest`);
    assert.ok(most <= 0.066, `${name} is squashed by ${most}`);
    assert.ok(top > 2.5, `${name} does not leave the ground`);
  }
});

test('asleep in a list it comes to rest', () => {
  const life = born({ width: 96 });
  life.feel('sleeping');
  assert.ok(run(life, 10) < 9);
});

test('an idle one in a list keeps still', () => {
  assert.ok(run(born(), 5) < 3);
});

test('every character can be told what to do with each limb it has', () => {
  for (const name of Object.keys(CHARACTERS)) {
    const { limbs } = born({ name }).body;
    assert.ok(limbs.length <= 8, name);
    for (const { kind } of limbs) assert.ok(kind in rest() || kind === 'hang', `${name}: ${kind}`);
  }
});

test('two of the same that do the same share a picture, until one of them is touched', () => {
  const [one, two] = [born({ width: 96 }), born({ width: 96 })];
  const now = performance.now() + 5000;
  for (const life of [one, two]) life.quickened = 0;
  one.melts = two.melts = false;
  assert.ok(one.key(now));
  assert.equal(one.key(now), two.key(now));
  two.touch(true, 150, 150);
  assert.equal(two.key(now), '');
});

test('one face melts into the next instead of jumping', () => {
  const life = born();
  const before = life.face.open;
  life.feel('done');
  life.advance(1 / 60, 0);
  assert.ok(life.face.open > before && life.face.open < 0.5, `${life.face.open}`);
  run(life, 1.5);
  near(life.face.open, 1);
  near(life.face.left, 0);
});

test('for people who want less motion it stands still, with the right face', () => {
  const life = born({ calm: true });
  const before = JSON.stringify(life.body.pose(285));
  life.look(1, 1);
  life.feel('error');
  assert.equal(life.advance(1 / 60, 0), false);
  const pose = JSON.stringify(life.body.pose(285));
  assert.equal(pose, before);
  assert.equal(life.advance(1, 0), false);
  assert.equal(JSON.stringify(life.body.pose(285)), pose);
  assert.ok(life.face.bend < 0);
});
