// One loop serves every avatar on the page and stops when nothing moves, so a list of hundreds costs next to
// nothing. Each turn it asks what the page is busy with (page.js) and what the machine can give (pace.js), moves
// those whose turn it is and draws them. Whoever has no picture yet goes first, then whoever is touched.
import * as stage from '../plush/stage.js';
import { planAll } from './moments.js';
import { Pace, startFor } from './pace.js';
import { attend, hidden, rests, types } from './page.js';

const { able, busy, known, pixelsFor, quick, ready } = stage;
const PAUSE = 60; // the most milliseconds between two pictures without a graphics chip
const SOFT = 250; // after a pause they do not all start again in the same frame
const LOOK = 900; // how often to look for page parts that were closed or opened
const VISIBLE = { opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true };

/** Everybody on screen. @type {Set<import('./life.js').Life>} */
export const seen = new Set();
/** Whoever moves, or needs a new picture. @type {Set<import('./life.js').Life>} */
const moving = new Set();
const ahead = new Set(); // about to scroll into view, without a picture so far
/** Whoever has their turn in this frame. @type {Set<import('./life.js').Life>} */
const drawing = new Set();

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

const redraw = () => {
  for (const life of seen) life.again();
};
/** Somebody comes on screen, or leaves it. */
export const enter = (life) => {
  ahead.delete(life);
  seen.add(life);
  if (seen.size === 1) attend(true, wake, redraw);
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
export const near = (life) => {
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
const soon = [];
const TOGETHER = 1; // from so many milliseconds a turn on
// How much bigger than shown pictures are drawn, from 0 to 1. With many at once they are a little less smooth before
// anybody gets fewer of them. That changes seldom and in steps, or hairs would flicker: less at once, more after a while.
let fine = 1;
let plenty = 0; // for how many turns there has been room for more
const FINER = 0.25;
const SOON = 60;
const LONG = 25; // milliseconds for one picture that nobody has time for
let worn = false; // whether one ever took that long
/** Whether there is time for more pixels than the screen has. */
export const lavish = () => !worn && paceNow().plan.level < 2;
const costOf = (life, fine) => Pace.size(pixelsFor(life.width * life.dots, pace.plan.level, fine, life.spare));
const refine = (room) => {
  let [rough, all] = [0, 0];
  for (const life of due) {
    if (!life.width) continue;
    rough += costOf(life, 0);
    all += costOf(life, 1);
  }
  const enough = all > rough ? Math.min(1, Math.max(0, (room - rough) / (all - rough))) : 1;
  if (enough < fine) [fine, plenty] = [Math.floor(enough / FINER) * FINER, 0];
  else if (enough < fine + FINER) plenty = 0;
  else if (++plenty > SOON) [fine, plenty] = [fine + FINER, 0];
};
/** Finds everybody whose turn it is, twins behind the one they follow. Returns when the next one is. */
const gather = (now, still, slow) => {
  let next = Infinity;
  due.length = soon.length = 0;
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
    if (at > now) {
      next = Math.min(next, at);
      if (at - now < (now - life.moved) * 1.2) soon.push(life);
    } else due.push(life);
  }
  // Where a turn costs the same however many are in it, those who are halfway to theirs come along, and from then on
  // everybody keeps the same time.
  if (due.length && pace.turn > TOGETHER) due.push(...soon);
  for (const life of due) life.rank = rank(life);
  return next;
};
/** Whether somebody can be drawn right now. Meeting somebody new takes a moment, so that is one in a turn. */
const meets = ({ character }, size) => {
  if (known(character, size)) return true;
  if (met) return false;
  met = true;
  return !stage.meet || stage.meet(character, size);
};
/** Takes as many of them as this frame has room for. */
const choose = (first) => {
  due.sort((a, b) => a.rank - b.rank || a.moved - b.moved);
  const room = quick() ? pace.room(first) : { pixels: 1, pictures: 1 };
  refine(room.pixels);
  met = false;
  let pixels = 0;
  let short;
  drawing.clear();
  for (const life of due) {
    if (drawing.size >= room.pictures) {
      short = 'pictures';
      break;
    }
    if (!life.width) {
      moving.delete(life);
      continue;
    }
    const size = life.width * life.dots;
    if (!meets(life, size)) continue;
    const cost = costOf(life, fine);
    if (drawing.size && pixels + cost > room.pixels) {
      short = 'pixels';
      break;
    }
    pixels += cost;
    drawing.add(life);
  }
  return { pixels, short };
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
    const job = life.picture(goes ? pace.plan.level : Math.max(0, pace.plan.level - 1), goes);
    // Whoever stands still is drawn once, so that one is worth it.
    job.fine = goes ? fine : 1;
    jobs.push(job);
  }
  if (jobs.length) stage.draw(jobs);
};

/** Tells the pace how the time since the last frame went. */
const measure = (now) => {
  const took = last ? now - last : 0;
  const told = stage.spent?.();
  if (told?.chip > told?.pictures * LONG) {
    fine = 0;
    worn = true;
  }
  paceNow().frame({ took, passed: turned ? now - turned : 0, ...told });
  last = turned = now;
};
/** Stands still while the page is busy, and goes on after it. Returns how long it still rests. */
const pauseOrGoOn = (now) => {
  const rest = rests(now);
  if (paused && !rest) {
    for (const life of moving) if (life.drawn) life.resume(now, SOFT);
  }
  paused = rest > 0;
  if (!rest) lookAround(now);
  return rest;
};
/** Draws those whose turn it is. Returns when the first of them is due again. */
const serve = (now, start) => {
  const { pixels, short } = choose(due.some((life) => !life.drawn));
  drawAll(now);
  // Meeting somebody happens once, and says nothing about what a picture costs.
  if (met) last = 0;
  else pace.drew({ main: performance.now() - start, pictures: drawing.size, pixels, short });
  let next = Infinity;
  for (const life of drawing) if (moving.has(life)) next = Math.min(next, life.next(pace, false));
  return next;
};

/** Sewing starts while the programs still compile: asking for somebody orders them. */
const sewAhead = () => {
  for (const life of moving) known(life.character);
};

/** Whether somebody still has to wait for a turn, or the chip is not done. */
const waits = (isReady) => due.length > drawing.size || !isReady || busy();
/** The page gets as long as the pictures took. */
const yieldAfter = (start) => {
  const done = performance.now();
  free = done + Math.min(PAUSE, done - start);
};

function frame(now) {
  running = false;
  if (hidden() || !able()) return;
  const start = performance.now();
  // Asked first and always, so that what it cost before a pause is not taken for a frame.
  const isReady = ready();
  if (!isReady) sewAhead();
  measure(now);
  const rest = pauseOrGoOn(now);
  let next = gather(now, paused, types(now));
  if (isReady && due.length) next = Math.min(next, serve(now, start));
  if (!quick()) yieldAfter(start);
  sleep(now, waits(isReady) ? now : next, rest);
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

stage.whenBack(redraw);
stage.whenGone(() => {
  moving.clear();
  for (const life of seen) life.plain();
});
