// What makes an avatar feel alive. At its own random moments it blinks, looks around and, now and
// then, does its little trick. The eyes go first, the head follows them and the body follows the head.
// One loop serves every avatar on the page and stops when nothing moves, so a list of hundreds costs
// next to nothing.
//
// What a state or a moment looks like is in acting.js, what a body makes of it in plush/motion.js.
import { faceNumbers, mood } from '../plush/face.js';
import { Body, rest } from '../plush/motion.js';
import { able, busy, draw, known, quick, ROOM, ready, whenBack, whenGone } from '../plush/stage.js';
import { act, ease, MOMENTS } from './acting.js';

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];

// How long to wait between two moments, and what may happen. Sleepers stay asleep.
const HABITS = {
  idle: { wait: [1300, 4200], acts: ['blink', 'blink', 'blink', 'blinks', 'look', 'look', 'look', 'trick'] },
  working: { wait: [500, 1500], acts: ['read', 'read', 'read', 'blink'] },
  attention: { wait: [1200, 2600], acts: ['blink', 'blinks', 'look'] },
  error: { wait: [1500, 3600], acts: ['blink', 'look'] },
};
const UNASKED = ['blink', 'blinks', 'trick'];
const HELLOS = ['laugh', 'wink', 'wow', 'wave', 'laugh', 'twirl'];
const GLANCES = [
  [-0.8, 0],
  [0.8, 0],
  [-0.6, -0.6],
  [0.6, -0.6],
  [0, -0.8],
];

// Pictures a second. Breathing and slowly turning needs few; whatever is quick gets every frame there is.
const QUICK = 60;
const EASY = 30; // a blink, a look around
const RATE = { idle: 15, working: 30, attention: 30, done: 30, sleeping: 12, error: 15 };
const ALONE = 900; // so long after its last own movement somebody is just like its twins again
// What these play has no beginning, so everybody plays it at the same time.
const ENDLESS = ['idle', 'working', 'sleeping'];

// At rest it stands a little sideways, so you see that it is round. The eyes still look at you.
const REST = -0.24;
const HEAD = [0.44, 0.36]; // how far the head turns and nods by itself, in radians
const CHEST = [0.3, 0.07]; // how far the body goes with it
const BACK = 0.42; // how far it leans in all, forward or back
const GAZE = 2.6; // how far the pupils travel, in units
const LITE = 32;
const LIST = 64; // smaller than this somebody is one of many
const BED = 128; // smaller than this nobody sees a sleeper breathe
const PAUSE = 60; // the most milliseconds between two pictures without a graphics chip
const EACH = 1e5; // handing a picture over costs as much as this many pixels, however small it is

const awake = new Map(); // life -> time of its next moment
const moving = new Set();
const unseen = new Set(); // lives whose picture is out of date
let running = false;
let nap = 0; // the timer that starts the loop again while everybody only breathes
let last = 0;
// Without a graphics chip the processor draws, and the page needs it too: until then it is the page's turn.
let free = 0;
let budget = 2.5e6; // how many pixels one frame may draw; the rest waits for the next. Follows the machine.
let timer = 0;
let due = Infinity;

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
/** Moves everybody whose turn it is, and says when the next one is. */
const moveAll = (now) => {
  let next = Infinity;
  const leaders = new Map();
  for (const life of moving) {
    const twin = life.key(now);
    if (twin && leaders.has(twin)) {
      life.follow(leaders.get(twin), now);
      continue;
    }
    const at = life.moved + 1000 / life.rate - 5;
    if (now < at && !life.hurries) {
      next = Math.min(next, at);
      continue;
    }
    if (life.advance(Math.min(0.3, (now - life.moved) / 1000), now) || life.plays) {
      unseen.add(life);
      next = Math.min(next, now + 1000 / life.rate - 5);
    } else moving.delete(life);
    if (twin) leaders.set(twin, life);
  }
  return next;
};
const drawUnseen = () => {
  let left = quick() ? budget : 1;
  const jobs = [];
  let isNew = false;
  for (const life of unseen) {
    if (left <= 0) break;
    // Meeting somebody takes the graphics chip a moment: one a frame.
    if (life.width && !known(life.character)) {
      if (isNew) continue;
      isNew = true;
    }
    unseen.delete(life);
    if (!life.width) continue;
    const job = life.picture();
    left -= (job.size * ROOM) ** 2 + EACH;
    jobs.push(job);
  }
  draw(jobs);
};
function frame(now) {
  const took = last ? now - last : 0;
  if (took && unseen.size) budget = Math.max(3e5, Math.min(6e6, budget * (took > 22 ? 0.85 : 1.08)));
  last = now;
  const next = moveAll(now);
  if (ready()) drawUnseen();
  const done = performance.now();
  if (!quick()) free = done + Math.min(PAUSE, done - now);
  running = done >= free && (unseen.size > 0 || busy() || next - now < 30);
  if (running) requestAnimationFrame(frame);
  else if (unseen.size || busy()) run();
  else if (next < Infinity) nap = setTimeout(run, next - now - 8);
}
whenBack(() => {
  for (const life of seen) life.again();
});
const seen = new Set();
whenGone(() => {
  moving.clear();
  unseen.clear();
  for (const life of seen) life.plain();
});

// The timer sleeps until the earliest moment on the page.
const wakeAt = (at) => {
  if (at >= due) return;
  clearTimeout(timer);
  due = at;
  timer = setTimeout(tick, Math.max(60, at - performance.now()));
};
function tick() {
  const now = performance.now();
  due = Infinity;
  for (const [life, at] of awake) {
    if (at > now) {
      wakeAt(at);
      continue;
    }
    if (!document.hidden) moment(life);
    life.plan();
  }
}

// Never the same hello twice in a row, by any avatar: a row of them reads as a crowd, not a chorus.
let greeted = '';

// One of the small things somebody does unasked.
const moment = (life) => {
  const name = pick(HABITS[life.state].acts);
  if (MOMENTS[name]) return life.act(name);
  // Somebody is already being looked at.
  if (life.near || life.watching) return;
  if (name === 'read') return life.look(rand(-0.8, 0.8), rand(0.15, 0.7), 0.3);
  life.look(...pick(GLANCES), 0.45);
  setTimeout(() => !life.near && life.lookAhead(), rand(700, 1500));
};

// The face somebody should wear now. Two blinks are one long one with the eyes open in the middle.
const expression = (life, now) => {
  const want = mood(life.state, life.doing);
  const since = now - life.since;
  if (life.doing === 'blinks' && since > 130 && since < 250) want.left = want.right = 1;
  return want;
};

const STILL = { idle: 0, working: 0.9, attention: 0.8, done: 3, sleeping: 1, error: 1 };
const LIDS = ['left', 'right'];
/** Takes the face and the eyes a step closer to where they should be. Returns whether they still move. */
const meltFace = (life, want, step) => {
  let moved = false;
  const melt = (from, to, rate, enough) => {
    if (Math.abs(to - from) < enough) return to;
    moved = true;
    return from + (to - from) * (1 - Math.exp(-rate * step));
  };
  for (const name of Object.keys(want)) {
    life.face[name] = melt(life.face[name], want[name], LIDS.includes(name) ? 38 : 17, 0.01);
  }
  life.gaze = life.gaze.map((v, i) => melt(v, life.gazeTo[i], 20, 0.02));
  return moved;
};

/** Everybody has its own rhythm, and keeps it: a page full of the same bot moves as one and is drawn as one. */
const phaseOf = (name) => [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 900, 7) / 100;

export class Life {
  /** The avatar's picture, who it shows, and how big it is on the page. */
  constructor(root, canvas) {
    this.root = root;
    this.canvas = canvas;
    this.state = 'idle';
    this.moved = 0;
    this.quickened = 0;
    this.began = 0;
    this.gaze = [0, 0];
    this.gazeTo = [0, 0];
    this.head = 1;
    this.twins = []; // canvases that show the same as this one
  }

  get small() {
    return this.width <= LITE;
  }
  /** Whether its state never stands still. Small ones only move when it means something. */
  get plays() {
    if (this.calm || !quick() || !this.body) return false;
    if (this.watching) return true;
    return !this.quiet || this.state === 'working' || this.state === 'attention';
  }
  /** Whether it is too small for anybody to see it breathe. */
  get quiet() {
    return this.width <= LITE || (this.state === 'sleeping' && this.width < BED);
  }

  /** Whether it is touched, jumps or plays something with its whole body: worth every frame. */
  get quick() {
    return !!this.finger || !!this.near || !!MOMENTS[this.doing]?.play || this.body.airborne;
  }
  /** Whether it does something of its own, so that no twin looks like it. */
  get lively() {
    return this.quick || !!this.doing || !!this.melts || this.watching;
  }
  get rate() {
    if (this.quick) return QUICK;
    const rate = this.lively || this.width > BED * 1.5 ? EASY : RATE[this.state];
    return this.width < LIST && !this.watching ? rate / 1.5 : rate;
  }
  /** The same name for everybody who looks just the same right now, or nothing for somebody who does not. */
  key(now) {
    if (this.lively || !this.plays || !ENDLESS.includes(this.state)) this.quickened = now;
    if (now - this.quickened < ALONE || !this.face || this.still) return '';
    return [this.character.name, this.color, this.state, this.width].join();
  }
  /** Shows what a twin shows, so that one picture is drawn for both. */
  follow(twin, now) {
    this.moved = now;
    this.began = twin.began;
    this.twin = twin;
    twin.twins.push(this.canvas);
  }

  /** Who it is. Returns whether that is somebody else than before. */
  dress(character, color) {
    const other = character !== this.character;
    if (!other && color === this.color) return false;
    if (other) {
      this.body = new Body(character);
      this.phase = phaseOf(character.name);
      this.#fit();
    }
    this.character = character;
    this.color = color;
    this.again();
    return other;
  }

  /** A new state starts with the eyes straight ahead. */
  feel(state) {
    if (state === this.state && this.face) return;
    this.state = state;
    this.root.dataset.s = state;
    this.began = ENDLESS.includes(state) ? (performance.now() / 1000) % 1e4 : 0;
    this.lookAhead();
    if (awake.has(this)) this.plan();
    this.again();
  }

  /** On screen or not, and how wide in CSS pixels. `calm` is for people who asked for less motion. */
  show(visible, calm) {
    this.visible = visible;
    this.calm = calm;
    this.root.toggleAttribute('data-off', !visible);
    this.plain();
    if (visible) {
      seen.add(this);
      if (!calm && !awake.has(this)) this.plan();
      this.again();
    } else {
      for (const list of [seen, awake, moving, unseen]) list.delete(this);
      this.still = true;
    }
    if (calm) awake.delete(this);
  }
  /** Without graphics there is still somebody: a plain round friend in the right colour. */
  plain() {
    const plain = !able();
    // An empty canvas: the friend is painted behind it.
    if (plain) this.canvas.width = this.canvas.height = 1;
    this.root.toggleAttribute('data-plain', plain);
  }
  #fit() {
    if (this.body) this.body.roof = this.small ? -5 : -12;
  }
  resize(width) {
    if (width === this.width) return;
    this.width = width;
    this.#fit();
    this.again();
  }

  /** Something changed: move there, and draw. */
  again() {
    if (!this.visible || !able()) return;
    this.hurries = true;
    unseen.add(this);
    if (!moving.has(this)) this.moved = performance.now() - 16;
    moving.add(this);
    run();
  }

  /** When the next small thing happens. Small ones keep still for longer: a list must not fidget. */
  plan() {
    const habit = HABITS[this.state];
    const at = habit ? performance.now() + rand(...habit.wait) * (this.small ? 3 : 1) : Infinity;
    awake.set(this, at);
    wakeAt(at);
  }

  /** A moment: the body plays it, the face follows. What it does unasked makes way. */
  act(name) {
    if (this.doing && !UNASKED.includes(this.doing)) return;
    clearTimeout(this.over);
    this.doing = name;
    this.since = performance.now();
    this.played = 0;
    this.root.dataset.act = name;
    this.again();
    this.over = setTimeout(() => {
      this.doing = undefined;
      delete this.root.dataset.act;
      this.again();
    }, MOMENTS[name].long * 1000);
  }
  hello() {
    if (this.doing && !UNASKED.includes(this.doing)) return;
    greeted = pick(HELLOS.filter((one) => one !== greeted));
    this.act(greeted);
  }

  /** Looks from -1 to 1 each way; the eyes go first and the head follows as far as `head` says. */
  look(x, y, head = 1) {
    this.gazeTo = [x * GAZE, y * GAZE];
    this.head = head;
    this.again();
  }
  lookAhead() {
    this.look(0, 0);
  }
  /** Looks at a point on the page. The further away it is, the more the eyes do and the less the head. */
  lookAt(px, py) {
    const box = this.root.getBoundingClientRect();
    if (!box.width) return;
    const x = px - (box.left + box.width / 2);
    const y = py - (box.top + box.height / 2);
    const far = Math.hypot(x, y) || 1;
    const reach = Math.min(1, far / (box.width * 0.6));
    const head = far > box.width * 2 ? Math.max(0.45, 1 - far / 1600) : 1;
    this.look((x / far) * reach, (y / far) * reach, head);
  }
  /** A finger on it, at a point on the page, or off it again. */
  touch(down, px = 0, py = 0) {
    this.finger = down;
    const box = this.root.getBoundingClientRect();
    const unit = 120 / (box.width || 1) / this.zoom;
    const x = (px - box.left - box.width / 2) * unit;
    const y = (py - box.top - box.height / 2) * unit;
    this.body.touch(x, y - 1, Body.away(this.width), down);
    this.again();
  }

  get zoom() {
    const born = this.doing === 'pop' ? 0.62 + 0.38 * ease(this.played / 0.22) : 1;
    // A small picture has no room to spare, except for whoever needs it to spread its arms.
    return (this.small ? 1.1 * Math.max(0.92, Math.min(1, 55 / this.body.span)) : 1) * born;
  }

  /** What is wanted of the body now: the state, a moment on top, and where it looks. */
  #aim(step, state = this.state) {
    const aim = rest();
    const { body, character, quiet, phase } = this;
    const me = { motion: character.motion, resting: character.resting, small: quiet, body, phase, step };
    me.waves = body.limbs.some((limb) => limb.kind === 'arm');
    me.now = this.began;
    act(state, aim, this.began, me);
    if (this.doing && MOMENTS[this.doing].play) {
      me.now = this.played;
      MOMENTS[this.doing].play(aim, this.played, me);
    }
    const sleeps = state === 'sleeping';
    const [x, y] = this.gaze.map((v) => (v / GAZE) * this.head * (sleeps ? 0 : 1));
    aim.head[1] += x * HEAD[0];
    aim.head[0] += y * HEAD[1];
    // The body goes where the head already is.
    const [nod, yaw] = body.head.map((s) => s.at);
    aim.body[1] += REST * (1 - Math.min(1, Math.abs(x))) + (sleeps ? 0 : (yaw / HEAD[0]) * CHEST[0] * Math.abs(x));
    aim.body[0] += (nod / HEAD[1]) * CHEST[1] * Math.abs(y);
    if (this.near && !sleeps) for (const side of aim.ear) side[0] += 0.22;
    // There is no room to come closer in a small picture.
    if (this.small) aim.z = Math.min(0, aim.z);
    body.give(aim);
    // Looking up, being startled and being pushed add up, but a neck only goes so far.
    const nods = aim.head[0] + aim.body[0];
    aim.head[0] += BACK * Math.tanh(nods / BACK) - nods;
    return aim;
  }

  /** Lets time pass. Returns whether something still moves. */
  advance(step, now) {
    if (this.twin) {
      this.body.become(this.twin.body);
      this.twin = undefined;
    }
    this.moved = now;
    this.hurries = false;
    const want = expression(this, now);
    this.began += step;
    this.played += step;
    if (this.calm || !quick()) {
      this.face = want;
      this.gaze = [0, 0];
      // A pose from the middle of what the state plays, for a machine that is too slow to move. For people who
      // want no motion the body stays as it is, and only the face changes.
      const began = this.began;
      this.began = this.calm ? 0 : STILL[this.state];
      this.body.settle(this.#aim(0, this.calm ? 'idle' : this.state));
      this.began = began;
      return false;
    }
    if (!this.face || this.still) {
      this.still = false;
      this.face = want;
      this.gaze = [...this.gazeTo];
      this.body.settle(this.#aim(0));
    }
    this.melts = meltFace(this, want, step);
    return this.body.move(step, this.#aim(step)) || this.melts || !!this.doing;
  }

  /** Everything its picture is drawn from. */
  picture() {
    const { canvas, character, color, zoom, face, gaze, small, body } = this;
    const away = Body.away(this.width);
    // The body is turned a little and the eyes look at you, so they go the other way.
    const [x, y] = gaze;
    const back = -(body.body[1].at + body.head[1].at - (x / GAZE) * 0.6) * 2.4;
    const numbers = faceNumbers(character.face, color ?? character.color, face, [x + back, y], small ? 1.25 : 1);
    this.root.toggleAttribute('data-drawn', true);
    const twins = this.twins;
    this.twins = [];
    const dots = quick() ? Math.min(2, globalThis.devicePixelRatio || 1) : 1;
    return {
      canvases: [canvas, ...twins],
      character,
      color,
      size: this.width * dots,
      brisk: dots > 1.4 && this.plays && (this.quick || this.state === 'working' || this.state === 'attention'),
      pose: { ...body.pose(away), ...numbers, zoom },
    };
  }

  /** Follows the pointer wherever it is on the page, or stops doing so. */
  watch(on) {
    if (on === !!this.watching) return;
    this.watching = on;
    if (on) watchers.add(this);
    else {
      watchers.delete(this);
      this.lookAhead();
    }
    if (on && watchers.size === 1) addEventListener('pointermove', onMove, { passive: true });
    if (!watchers.size) removeEventListener('pointermove', onMove);
    this.again();
  }
}

const watchers = new Set();
let pointer = null;
const follow = () => {
  for (const life of watchers) life.lookAt(pointer.x, pointer.y);
  pointer = null;
};
const onMove = (e) => {
  if (!pointer) requestAnimationFrame(follow);
  pointer = { x: e.clientX, y: e.clientY };
};
