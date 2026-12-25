// The body by itself, and who shares a picture with whom.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTERS } from '../src/characters/index.js';
import { Life } from '../src/core/life.js';
import { Body, rest } from '../src/plush/motion.js';

const FRAME = 1 / 60;
const page = () => ({
  dataset: {},
  toggleAttribute() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 96, height: 96 }),
});

test('a jump goes down first, then up, and lands', () => {
  const body = new Body(CHARACTERS.bloop);
  body.settle(rest());
  body.jump();
  const way = [];
  for (let i = 0; i < 180; i++) {
    body.move(FRAME, rest());
    way.push(body.lift.at);
  }
  const top = way.indexOf(Math.max(...way));
  assert.ok(Math.min(...way.slice(0, top)) < -2, 'it crouches');
  assert.ok(way[top] > 5, 'it leaves the floor');
  assert.ok(Math.abs(way.at(-1)) < 0.1, 'it stands again');
});

test('dropped from a height it falls to the floor', () => {
  const body = new Body(CHARACTERS.bloop);
  body.settle(rest());
  const floor = body.pose(285).uMoved[1];
  body.drop(20);
  assert.ok(Math.abs(body.pose(285).uMoved[1] - (floor - 20)) < 1);
  for (let i = 0; i < 180; i++) body.move(FRAME, rest());
  assert.ok(Math.abs(body.pose(285).uMoved[1] - floor) < 0.1);
});

test('a finger on the side pushes it over, one that is gone does nothing', () => {
  const body = new Body(CHARACTERS.bloop);
  body.settle(rest());
  const still = rest();
  body.give(still);
  assert.deepEqual(still, rest());
  body.touch(20, 0, 285, true);
  for (let i = 0; i < 60; i++) body.move(FRAME, rest());
  const pushed = rest();
  body.give(pushed);
  assert.ok(pushed.x < -0.5, 'away from the finger');
  assert.ok(pushed.body[2] !== 0, 'and it leans');
});

test('whatever is slow gets every other frame, never less, and the rest every one', () => {
  const life = new Life(page(), {});
  life.dress(CHARACTERS.bloop);
  life.feel('idle');
  for (const width of [48, 96, 200]) {
    life.resize(width);
    life.advance(FRAME, 0);
    assert.ok([30, 60].includes(life.needed), `${life.needed} at ${width}`);
  }
  life.touch(true, 40, 40);
  assert.equal(life.needed, 60);
});

test('a clock that is a little early now and late then moves nobody in jerks', () => {
  const life = new Life(page(), {});
  life.dress(CHARACTERS.bloop);
  life.feel('working');
  life.resize(96);
  life.advance(FRAME, 0);
  const { body } = life;
  const { move } = body;
  let ticks = 0;
  body.move = function (...all) {
    ticks++;
    return move.apply(this, all);
  };
  const each = [];
  let at = 0;
  // Safari tells the time in whole milliseconds.
  for (let i = 1; i <= 240; i++) {
    const now = Math.floor((i * 1000) / 60 - (i % 3));
    ticks = 0;
    life.advance((now - at) / 1000, now);
    at = now;
    each.push(ticks);
  }
  assert.deepEqual(new Set(each), new Set([1]));
});

test('somebody who follows a twin is drawn with it, and goes on from there alone', () => {
  const [mine, other] = [{ id: 'mine' }, { id: 'other' }];
  const life = new Life(page(), mine);
  const twin = new Life(page(), other);
  for (const one of [life, twin]) {
    one.dress(CHARACTERS.bloop);
    one.feel('working');
    one.resize(96);
    for (let i = 0; i < 90; i++) one.advance(FRAME, i * 16);
  }
  const later = life.quickened + 5000;
  assert.equal(life.key(later), twin.key(later));
  twin.follow(life, later);
  assert.deepEqual(life.picture().canvases, [mine, other]);
  assert.deepEqual(life.picture().canvases, [mine], 'only for one picture');
  twin.advance(0, later);
  assert.ok(Math.abs(twin.body.lift.at - life.body.lift.at) < 0.01);
});
