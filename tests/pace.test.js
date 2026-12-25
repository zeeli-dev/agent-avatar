// How much avatars take of a machine: played by hand, with a chip and a page that are as slow as we say.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pace, STEPS, startFor } from '../src/core/pace.js';

const FRAME = 1000 / 60;
/** Plays so many seconds on a chip that needs `cost` milliseconds a picture at each level, 8 frames of 60 with one. */
const play = (pace, seconds, cost, { late = 0, main = 0.4, share = 0.5 } = {}) => {
  const steps = [];
  let chip;
  for (let i = 0; i < seconds * 60; i++) {
    const took = i % 100 < late * 100 ? FRAME * 2 : FRAME;
    pace.frame({ took, passed: took, chip, pictures: 1 });
    chip = undefined;
    if ((i * share * pace.plan.rate) % 1 < share * pace.plan.rate) {
      chip = cost[pace.plan.level];
      pace.drew({ main, pictures: 1, pixels: 1.5e5 });
    }
    steps.push(pace.step);
  }
  return steps;
};
const changes = (steps) => steps.filter((step, i) => i && step !== steps[i - 1]).length;

test('a phone starts modestly, a computer with everything', () => {
  assert.equal(startFor({ coarse: false, cores: 10, memory: 8 }), 0);
  assert.equal(startFor({ coarse: true, cores: 8, memory: 8 }), 1);
  assert.ok(startFor({ coarse: true, cores: 4, memory: 8 }) > startFor({ coarse: true, cores: 8, memory: 8 }));
  assert.ok(startFor({ coarse: true, cores: 8, memory: 2 }) > 2);
  assert.ok(startFor({ coarse: false, cores: 2, memory: 4 }) > 0);
  assert.equal(startFor({ coarse: false }), 0, 'a browser that does not say');
});

test('first those who only breathe get less, then pictures get simpler, then the rest, then small ones stand still', () => {
  const first = (test) => STEPS.findIndex(test);
  const order = [
    first(({ breath }) => breath < 1),
    first(({ level }) => level > 0),
    first(({ rate }) => rate < 1),
    first(({ still }) => still > 0),
  ];
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
  assert.ok(order[0] > 0 && new Set(order).size === 4);
});

test('a fast chip gives everything, also to a phone that started low', () => {
  assert.equal(play(new Pace(0), 20, [0.5, 0.3, 0.2]).at(-1), 0);
  const phone = play(new Pace(4), 60, [0.5, 0.3, 0.2]);
  assert.equal(phone[60 * 2], 4, 'not at once');
  assert.equal(phone.at(-1), 0);
});

test('a slow chip is given less within two seconds, although no frame is late', () => {
  const pace = new Pace(0);
  assert.ok(play(pace, 2, [14, 6, 1.5]).at(-1) >= 2);
});

test('a machine in between finds its step and does not go up and down', () => {
  const pace = new Pace(2);
  play(pace, 30, [16, 7, 1]);
  const later = play(pace, 120, [16, 7, 1]);
  assert.ok(changes(later) <= 6, `${changes(later)} changes in two minutes`);
  assert.ok(new Set(later).size <= 3, `${[...new Set(later)]}`);
});

test('late frames count, unless avatars have hardly anything to do with them', () => {
  assert.ok(play(new Pace(0), 6, [3, 2, 1], { late: 0.4 }).at(-1) >= 2);
  assert.equal(play(new Pace(0), 6, [0.1, 0.1, 0.1], { late: 0.4, main: 0.05 }).at(-1), 0);
});

test('a chip that takes its time because it has so little to do is not given less', () => {
  const pace = new Pace(1);
  let sent = 0;
  for (let i = 0; i < 60 * 20; i++) {
    // Every third picture is quick; the others wait for a chip that has to wake up first.
    const chip = sent ? (sent % 3 ? 45 : 1) : undefined;
    pace.frame({ took: FRAME, passed: FRAME, chip: i % 3 === 2 ? chip : undefined, pictures: 1 });
    if (i % 3) continue;
    sent++;
    pace.drew({ main: 0.4, pictures: 1, pixels: 3e5 });
  }
  assert.ok(pace.step <= 1, `${pace.step}`);
});

test('late frames while a page opens, before anybody is drawn, are not theirs', () => {
  const pace = new Pace(1);
  for (let i = 0; i < 120; i++) pace.frame({ took: i % 2 ? FRAME * 3 : FRAME, passed: FRAME * 2, chip: undefined });
  assert.equal(pace.step, 1);
});

test('a frame never asks for more than a share of the chip, and always for something', () => {
  const pace = new Pace(0);
  play(pace, 2, [6, 6, 6]);
  const { pixels, pictures } = pace.room(false);
  assert.ok(pixels > 0 && pixels < 1.5e5, `${pixels}`);
  assert.ok(pictures >= 1);
});
