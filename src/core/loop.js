// One loop serves every avatar on the page and stops when nothing moves, so a list of hundreds costs next to
// nothing. Each turn it asks what the page is busy with (page.js) and what the machine can give (pace.js), moves
// those whose turn it is and draws them. Whoever has no picture yet goes first, then whoever is touched.
import * as stage from '../plush/stage.js';
import { planAll } from './moments.js';
import { Pace, startFor } from './pace.js';
import { attend, hidden, rests, types } from './page.js';

const { able, busy, known, quick, ready, ROOM } = stage;
const PAUSE = 60; // the most milliseconds between two pictures without a graphics chip
const SOFT = 250; // after a pause they do not all start again in the same frame
const LOOK = 900; // how often to look for page parts that were closed or opened
const VISIBLE = { opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true };

/** Everybody on screen. */
export const seen = new Set();
const moving = new Set(); // whoever moves, or needs a new picture
const ahead = new Set(); // about to scroll into view, without a picture so far
const drawing = new Set(); // whoever has their turn in this frame

let running = false;
let nap = 0; // the timer that starts the loop again while everybody only breathes
let last = 0; // the frame before this one, 0 after a pause
let turned = 0; // the turn before this one
let looked = 0;
let paused = false;
let met = false; // whether this turn went to somebody new
let closed = false; // whether anybody is in a closed part of the page
// Without a graphics chip the processor draws, and the page needs it too: until then it is the page's turn.
let free = 0;

let pace;
/** How much there is to give, worked out once there is somebody to give it to. */
export const paceNow = () => {
  if (!pace) {
    const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
    const { hardwareConcurrency: cores, deviceMemory: memory } = globalThis.navigator ?? {};
    pace = new Pace(startFor({ coarse, cores, memory }));
  }
  return pace;
};

const run = () => {
  clearTimeout(nap);
  if (running) return;
  const wait = free - performance.now();
  if (wait > 0) {
    nap = setTimeout(run, wait);
    return;
  }
  running = true;
  last = 0;
  requestAnimationFrame(frame);
};
const wake = () => {
  if (hidden()) return;
  planAll();
  run();
};
/** Somebody has something to show. Returns whether it stood still until now. */
export const stir = (life) => {
  const stood = !moving.has(life);
  moving.add(life);
  run();
  return stood;
};
export const moves = (life) => moving.has(life);

/** Somebody comes on screen, or leaves it. */
export const enter = (life) => {
  ahead.delete(life);
  seen.add(life);
  if (seen.size === 1) attend(true, wake);
};
export const leave = (life) => {
  seen.delete(life);
  if (!ahead.has(life)) moving.delete(life);
  if (!seen.size) attend(false);
};
/** Somebody is no longer on the page at all. */
export const part = (life) => {
  ahead.delete(life);
  leave(life);
};
/** Somebody is close to the screen: there is time for a first picture before anybody sees it. */
export const expect = (life) => {
  if (life.drawn || seen.has(life)) return;
  ahead.add(life);
  stir(life);
};

/** Whether somebody can be seen where the page has it: a closed drawer often only fades out. */
const lookAround = (now) => {
  if (now - looked < LOOK) return;
  looked = now;
  closed = false;
  for (const life of seen) {
    const shut = life.root.getRootNode().host?.checkVisibility?.(VISIBLE) === false;
    if (life.shut && !shut) life.again();
    life.shut = shut;
    life.rest(shut || pace.plan.still > 0);
    closed ||= shut;
  }
};

/** Who comes first: 0 for somebody without a picture, 1 for somebody who is touched, 2 for the rest. */
const rank = (life) => (!life.drawn ? (ahead.has(life) ? 3 : 0) : life.finger || life.near ? 1 : 2);
const leaders = new Map();
const due = [];
/** Finds everybody whose turn it is, twins behind the one they follow. Returns when the next one is. */
const gather = (now, still, slow) => {
  let next = Infinity;
  due.length = 0;
  leaders.clear();
  for (const life of moving) {
    life.followers.length = 0;
    if (life.drawn && (still || life.shut)) continue;
    const twin = life.key(now);
    const leader = twin && leaders.get(twin);
    if (leader) {
      leader.followers.push(life);
      continue;
    }
    if (twin) leaders.set(twin, life);
    const at = life.next(pace, slow);
    if (at > now) next = Math.min(next, at);
    else {
      life.rank = rank(life);
      due.push(life);
    }
  }
  return next;
};
/** Takes as many of them as this frame has room for. */
const choose = (first) => {
  due.sort((a, b) => a.rank - b.rank || a.moved - b.moved);
  const room = quick() ? pace.room(first) : { pixels: 1, pictures: 1 };
  met = false;
  let pixels = 0;
  drawing.clear();
  for (const life of due) {
    if (drawing.size >= room.pictures) break;
    if (!life.width) {
      moving.delete(life);
      continue;
    }
    const size = life.width * life.dots;
    if (!known(life.character, size)) {
      // Meeting somebody takes a moment: one at a time.
      if (met) continue;
      met = true;
      if (stage.meet && !stage.meet(life.character, size)) continue;
    }
    const cost = Pace.size(size * ROOM);
    if (drawing.size && pixels + cost > room.pixels) break;
    pixels += cost;
    drawing.add(life);
  }
  return pixels;
};
const drawAll = (now) => {
  // Everything that is read from the page comes before anything that is written to it.
  for (const life of drawing) life.locate(now);
  const jobs = [];
  for (const life of drawing) {
    const goes = life.advance((now - life.moved) / 1000, now) || life.plays;
    if (!goes || ahead.delete(life)) moving.delete(life);
    for (const twin of life.followers) twin.follow(life, now);
    life.followers.length = 0;
    jobs.push(life.picture(goes ? pace.plan.level : Math.max(0, pace.plan.level - 1), goes));
  }
  if (jobs.length) stage.draw(jobs);
};

function frame(now) {
  running = false;
  if (hidden() || !able()) return;
  const start = performance.now();
  const took = last ? now - last : 0;
  paceNow();
  // Always asked, so that what it cost before a pause is not taken for a frame.
  const isReady = ready();
  pace.frame({ took, passed: turned ? now - turned : 0, chip: stage.spent?.()?.chip });
  last = turned = now;
  const rest = rests(now);
  if (paused && !rest) {
    for (const life of moving) if (life.drawn) life.resume(now, SOFT);
  }
  paused = rest > 0;
  if (!rest) lookAround(now);
  let next = gather(now, paused, types(now));
  if (isReady && due.length) {
    const first = due.some((life) => !life.drawn);
    const pixels = choose(first);
    drawAll(now);
    // Meeting somebody happens once, and says nothing about what a picture costs.
    if (met) last = 0;
    else pace.drew({ main: performance.now() - start, pictures: drawing.size, pixels });
    for (const life of drawing) if (moving.has(life)) next = Math.min(next, life.next(pace, false));
  }
  const waits = due.length > drawing.size || !isReady || busy();
  const done = performance.now();
  if (!quick()) free = done + Math.min(PAUSE, done - start);
  sleep(now, waits ? now : next, rest);
}
/** Goes on with the next frame, after a nap, or once somebody stirs. */
const sleep = (now, next, rest) => {
  if (rest && next > now) next = now + rest;
  if (closed) next = Math.min(next, looked + LOOK + 10);
  if (performance.now() < free) {
    if (next < Infinity) run();
  } else if (next - now < 30) {
    running = true;
    requestAnimationFrame(frame);
  } else if (next < Infinity) nap = setTimeout(run, next - now - 8);
};

stage.whenBack(() => {
  for (const life of seen) life.again();
});
stage.whenGone(() => {
  moving.clear();
  for (const life of seen) life.plain();
});
