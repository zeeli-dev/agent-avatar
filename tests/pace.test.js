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
    const often = (share * pace.plan.most) / 60;
    if ((i * often) % 1 < often) {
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
  assert.ok(startFor({ coarse: true, cores: 8, memory: 2 }) > 1);
  assert.equal(startFor({ coarse: true, cores: 4 }), 0, 'an iPhone: always four cores, and no word about memory');
  assert.ok(startFor({ coarse: false, cores: 2, memory: 4 }) > 0);
  assert.equal(startFor({ coarse: false }), 0, 'a browser that does not say');
});

test('first pictures get simpler, then there are fewer, evenly, and then small ones stand still', () => {
  const first = (test) => STEPS.findIndex(test);
  const order = [first(({ level }) => level > 0), first(({ most }) => most < 60), first(({ still }) => still > 0)];
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
  assert.ok(order[0] > 0 && new Set(order).size === 3);
  // Anything that does not fit into sixty frames comes now after one frame and now after two.
  for (const { most } of STEPS) assert.equal(60 % most, 0);
});

test('a fast chip gives everything, also to a phone that started low', () => {
  assert.equal(play(new Pace(0), 20, [0.5, 0.3, 0.2]).at(-1), 0);
  const phone = play(new Pace(4), 60, [0.5, 0.3, 0.2]);
  assert.equal(phone[60 * 2], 4, 'not at once');
  assert.equal(phone.at(-1), 0);
});

test('a slow chip is given less within two seconds, although no frame is late', () => {
  const pace = new Pace(0);
  play(pace, 2, [14, 6, 1.5]);
  assert.ok(pace.plan.level > 0);
});

test('one answer that took very long is enough, whatever was known before', () => {
  const pace = new Pace(0);
  play(pace, 5, [0.5, 0.3, 0.2]);
  assert.equal(pace.step, 0);
  pace.drew({ main: 0.4, pictures: 1, pixels: 1.5e5 });
  pace.frame({ took: FRAME, passed: FRAME, chip: 600, pictures: 1 });
  play(pace, 0.5, [0.5, 0.3, 0.2]);
  assert.ok(pace.step > 0);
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

test('frames that come early and late in turn are not late', () => {
  const pace = new Pace(1);
  // Safari on an iPhone: sixty frames a second, some milliseconds to either side.
  for (let i = 0; i < 1200; i++) {
    pace.frame({ took: [17, 26, 8, 17, 11, 22][i % 6], passed: 16.7, chip: 1, pictures: 1 });
    pace.drew({ main: 1, pictures: 1, pixels: 4e5 });
  }
  assert.ok(pace.usual > 14, `a frame takes ${pace.usual}`);
  assert.ok(pace.step <= 1, `step ${pace.step}`);
});

/** Safari: a turn holds up the page for `turn` milliseconds whatever is in it, and the chip says nothing. */
const safari = (pace, seconds, { turn, each = 0.1, avatars }) => {
  const drawn = [];
  for (let i = 0; i < seconds * 60; i++) {
    pace.frame({ took: 16.7, passed: 16.7 });
    if (i % (60 / pace.plan.most)) continue;
    const pictures = Math.min(avatars, pace.room(false).pictures);
    drawn.push(pictures);
    const main = turn * (0.8 + 0.4 * ((i * 0.618) % 1)) + each * pictures;
    pace.drew({ main, pictures, pixels: 2e5 * pictures, short: pictures < avatars ? 'pictures' : undefined });
  }
  return drawn;
};

test('where every turn costs the same, all are in it and get every frame', () => {
  for (const avatars of [1, 6, 14]) {
    const pace = new Pace(0);
    // First there was only one, so nobody knows what a second one costs.
    safari(pace, 3, { turn: 4, avatars: 1 });
    const drawn = safari(pace, 5, { turn: 4, avatars });
    assert.equal(drawn.at(-1), avatars);
    assert.equal(pace.plan.most, 60);
    assert.equal(pace.plan.level, 0);
  }
});

test('a few slow turns at the start do not make pictures look dear', () => {
  const pace = new Pace(0);
  // Everybody is new: their hairs are taken in. After that a turn takes three milliseconds, whoever is in it.
  for (let i = 0; i < 60 * 6; i++) {
    pace.frame({ took: FRAME, passed: FRAME });
    const pictures = Math.min(6, pace.room(false).pictures);
    const main = i < 4 ? 4 + pictures * 4 : 3 + pictures * 0.1;
    pace.drew({ main, pictures, pixels: 6e5, short: pictures < 6 ? 'pictures' : undefined });
  }
  assert.equal(pace.step, 0);
  assert.ok(pace.room(false).pictures >= 6);
});

test('what a chip said is forgotten once it says nothing any more', () => {
  const pace = new Pace(0);
  const turn = (chip) => {
    pace.frame({ took: FRAME, passed: FRAME, chip, pictures: 14 });
    const pixels = 14 * 2e5;
    pace.drew({ main: 2, pictures: 14, pixels, short: pace.room(false).pixels < pixels ? 'pixels' : undefined });
  };
  // Safari: the first few answers come while the chip wakes up, and then nobody asks, because asking is dear.
  for (let i = 0; i < 8; i++) turn(i ? 12 : undefined);
  for (let i = 0; i < 60 * 8; i++) turn();
  assert.equal(pace.step, 0);
  assert.ok(pace.room(false).pixels >= 14 * 2e5);
});

test('where turns take too long there are half as many, as fine as before', () => {
  const pace = new Pace(0);
  safari(pace, 2, { turn: 9, avatars: 6 });
  assert.equal(pace.plan.most, 30);
  assert.equal(pace.plan.level, 0);
});
