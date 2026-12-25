// Time is real, however rarely somebody is drawn: fewer pictures, never slow motion.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTERS } from '../src/characters/index.js';
import { MOMENTS } from '../src/core/acting.js';
import { Life } from '../src/core/life.js';
import { STATES } from '../src/core/parts.js';
import { Body, rest } from '../src/plush/motion.js';

const page = () => ({
  dataset: {},
  toggleAttribute() {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 96, height: 96 }),
});
const born = (name, state) => {
  const life = new Life(page(), { getContext: () => ({ drawImage() {} }) });
  life.dress(CHARACTERS[name]);
  life.resize(96);
  life.feel(state);
  life.began = 0;
  life.left = 0;
  life.advance(0, 0);
  return life;
};
const numbers = (life) => Object.values(life.picture().pose).flatMap((v) => (v.length === undefined ? [v] : [...v]));
const same = (a, b, what) => {
  assert.equal(a.length, b.length, what);
  for (const [i, v] of a.entries()) assert.ok(Math.abs(v - b[i]) < 1e-6, `${what}: ${v} is not ${b[i]}`);
};
/** Plays `seconds` at so many pictures a second. What happens in it happens at whole fifths of a second. */
const play = (life, seconds, often, events = {}) => {
  for (let i = 0; i < Math.round(seconds * often); i++) {
    if (i % (often / 5) === 0) events[Math.round((i / often) * 5)]?.(life, (i / often) * 1000);
    life.advance(1 / often, ((i + 1) / often) * 1000);
  }
  return life;
};
const RATES = [60, 20, 5];

test('every state is at the same place at the same time at 60, 20 and 5 pictures a second', () => {
  for (const name of ['teddy', 'buzz', 'telly', 'boo', 'octo'])
    for (const state of STATES)
      for (const seconds of [0.4, 1, 2.6, 7]) {
        const [all, some, few] = RATES.map((often) => numbers(play(born(name, state), seconds, often)));
        same(all, some, `${name} ${state} after ${seconds} s at 20`);
        same(all, few, `${name} ${state} after ${seconds} s at 5`);
      }
});

test('so is every moment, a look and a finger', () => {
  for (const name of Object.keys(MOMENTS)) {
    const events = {
      2: (life, now) => {
        life.act(name);
        clearTimeout(life.over);
        life.since = now;
      },
      4: (life) => life.look(0.8, -0.3),
      9: (life) => life.touch(true, 70, 60),
      12: (life) => life.touch(false),
    };
    for (const seconds of [0.8, 1.4, 3]) {
      const [all, some, few] = RATES.map((often) => numbers(play(born('teddy', 'idle'), seconds, often, events)));
      same(all, some, `${name} after ${seconds} s at 20`);
      same(all, few, `${name} after ${seconds} s at 5`);
    }
  }
});

test('a jump takes as long at 5 pictures a second as at 60', () => {
  const lands = RATES.map((often) => {
    const body = new Body(CHARACTERS.bloop);
    body.settle(rest());
    body.jump();
    let t = 0;
    while (body.airborne && t < 5) {
      body.move(1 / often, rest());
      t += 1 / often;
    }
    return t;
  });
  for (const t of lands) assert.ok(Math.abs(t - lands[0]) <= 0.2, `${lands}`);
});

test('after a long gap it is where it would have been, and nothing explodes or plays late', () => {
  for (const name of Object.keys(CHARACTERS))
    for (const gap of [1.2, 3, 60, 4000]) {
      const life = born(name, 'done');
      life.act('twirl');
      clearTimeout(life.over);
      life.advance(1 / 60, life.since);
      life.advance(gap, life.since + gap * 1000);
      assert.equal(life.doing, gap > 1.3 ? undefined : 'twirl', name);
      assert.ok(numbers(life).every(Number.isFinite), name);
      assert.ok(Math.abs(life.began - gap) < 0.05, `${life.began} after ${gap}`);
      if (gap < 3) continue;
      // The two jumps of somebody who is done were long ago.
      assert.ok(Math.abs(life.body.spin) < 1e-6 && life.body.lift.at < 12, name);
    }
});

test('a pause ends softly: it goes on from where it stood, to what is on now', () => {
  const life = born('teddy', 'working');
  play(life, 2, 60);
  const [before, began, x] = [life.body.lift.at, life.began, life.body.x.at];
  life.moved = 2000;
  life.resume(5000, 250);
  assert.ok(Math.abs(life.began - began - 3) < 1e-9, 'three seconds have passed');
  assert.equal(life.body.lift.at, before);
  assert.equal(life.body.x.at, x);
  life.advance(1 / 60, 5017);
  assert.ok(Math.abs(life.body.lift.at - before) < 0.6, 'no jump from one picture to the next');
});

test('a moment that had no chance to begin does not happen late', () => {
  const life = born('teddy', 'idle');
  life.act('wave');
  clearTimeout(life.over);
  life.advance(1 / 60, life.since + 2000);
  assert.equal(life.doing, undefined);
});
