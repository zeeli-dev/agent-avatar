// When the small things happen that nobody asks for: a blink, a glance, a trick. Everybody has their own random
// moments. Many small ones on a page take turns: a list must not fidget, and only a few move at once.
import { MOMENTS } from './acting.js';
import { hidden, rests } from './page.js';

export const rand = (min, max) => min + Math.random() * (max - min);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];

// How long to wait between two moments, and what may happen. Sleepers stay asleep.
const HABITS = {
  idle: { wait: [1300, 4200], acts: ['blink', 'blink', 'blink', 'blinks', 'look', 'look', 'look', 'trick'] },
  working: { wait: [500, 1500], acts: ['read', 'read', 'read', 'blink'] },
  attention: { wait: [1200, 2600], acts: ['blink', 'blinks', 'look'] },
  error: { wait: [1500, 3600], acts: ['blink', 'look'] },
};
const GLANCES = [
  [-0.8, 0],
  [0.8, 0],
  [-0.6, -0.6],
  [0.6, -0.6],
  [0, -0.8],
];
const TURNS = [350, 900]; // between the moments of two who are one of many

const awake = new Map(); // life -> time of its next moment
let timer = 0;
let due = Infinity;
let open = 0; // when the next one of many may

// The timer sleeps until the earliest moment on the page.
const wakeAt = (at) => {
  if (at >= due) return;
  clearTimeout(timer);
  due = at;
  timer = setTimeout(tick, Math.max(60, at - performance.now()));
};
const tick = () => {
  const now = performance.now();
  due = Infinity;
  if (hidden()) return;
  const holds = rests(now) > 0;
  for (const [life, at] of awake) {
    if (at > now) wakeAt(at);
    else if (holds || life.shut) plan(life);
    else if (life.crowded && now < open) sleepUntil(life, open + rand(0, TURNS[1]));
    else {
      if (life.crowded) open = now + rand(...TURNS);
      moment(life);
      plan(life);
    }
  }
};
const sleepUntil = (life, at) => {
  awake.set(life, at);
  if (at < Infinity) wakeAt(at);
};

/** When the next small thing happens. Small ones keep still for longer. */
export const plan = (life) => {
  const habit = HABITS[life.state];
  sleepUntil(life, habit ? performance.now() + rand(...habit.wait) * (life.small ? 3 : 1) : Infinity);
};
/** Back on the page: whatever was due meanwhile is over, and everybody starts anew. */
export const planAll = () => {
  for (const life of awake.keys()) plan(life);
};
export const planned = (life) => awake.has(life);
export const forget = (life) => awake.delete(life);

/** One of the small things somebody does unasked. */
const moment = (life) => {
  const name = pick(HABITS[life.state].acts);
  if (MOMENTS[name]) return life.act(name);
  // Somebody is already being looked at.
  if (life.near || life.watching) return;
  if (name === 'read') return life.look(rand(-0.8, 0.8), rand(0.15, 0.7), 0.3);
  life.look(...pick(GLANCES), 0.45);
  setTimeout(() => !life.near && life.lookAhead(), rand(700, 1500));
};
