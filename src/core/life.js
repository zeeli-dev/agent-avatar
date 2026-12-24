// What makes an avatar feel alive. At its own random moments it blinks, looks around and, now and
// then, does its little trick. Its head and body hang on springs: it turns to what it looks at, gives
// way when pressed, and its fluff trails behind. One loop serves every avatar on the page and stops
// when nothing moves, so a list of hundreds costs next to nothing.
//
// The body's hops and breaths are CSS (core/styles.js); everything here ends in a picture (plush/stage.js).
import { faceNumbers, mood } from '../plush/face.js';
import { able, draw, quick, ready, whenBack } from '../plush/stage.js';

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (v, most) => Math.max(-most, Math.min(most, v));

// How long to wait between two moments, and what may happen. Sleepers stay asleep.
const HABITS = {
  idle: { wait: [1300, 4200], acts: ['blink', 'blink', 'blink', 'blinks', 'look', 'look', 'look', 'trick'] },
  working: { wait: [500, 1500], acts: ['read', 'read', 'read', 'blink'] },
  attention: { wait: [1200, 2600], acts: ['blink', 'blinks', 'look'] },
  error: { wait: [1500, 3600], acts: ['blink', 'look'] },
};
const LENGTH = { blink: 130, blinks: 400, trick: 900, laugh: 1000, wink: 720, wow: 950, twirl: 1000, pop: 500 };
const HELLOS = ['laugh', 'wink', 'wow', 'laugh', 'wink', 'twirl'];
const GLANCES = [
  [-0.8, 0],
  [0.8, 0],
  [-0.6, -0.6],
  [0.6, -0.6],
  [0, -0.8],
];

// At rest it stands a little sideways, so you see that it is round.
const REST = [-0.2, 0.03];
const HEAD = [0.68, 0.42]; // how far the head turns and nods, in radians
const GAZE = 2.6; // how far the pupils travel, in units
const STIFF = 170;
const DAMP = 15;
const LITE = 32;
const EACH = 2e5; // handing a picture over costs as much as this many pixels, however small it is

const spring = () => ({ at: 0, speed: 0, to: 0 });
const swing = (s, step) => {
  s.speed += ((s.to - s.at) * STIFF - s.speed * DAMP) * step;
  s.at += s.speed * step;
  return Math.abs(s.to - s.at) > 0.002 || Math.abs(s.speed) > 0.02;
};

const awake = new Map(); // life -> time of its next moment
const moving = new Set();
const unseen = new Set(); // lives whose picture is out of date
let running = false;
let last = 0;
let odd = false;
let budget = 1.5e6; // how many pixels one frame may draw; the rest waits for the next. Follows the machine.
let timer = 0;
let due = Infinity;

const run = () => {
  if (running) return;
  running = true;
  last = 0;
  requestAnimationFrame(frame);
};
/** Only the big ones that watch you sway all the time. */
const sways = (life) => life.watching && !life.calm && quick() && life.state !== 'sleeping';
/** One step for everybody who moves. Someone who only sways is drawn half as often. */
const moveAll = (step, now) => {
  for (const life of moving) {
    if (life.advance(step, now) || (sways(life) && odd)) unseen.add(life);
    else if (!sways(life)) moving.delete(life);
  }
};
const drawUnseen = (now) => {
  let left = quick() ? budget : 1;
  for (const life of unseen) {
    if (left <= 0) break;
    unseen.delete(life);
    left -= paint(life, now);
  }
};
function frame(now) {
  const took = last ? now - last : 0;
  if (took && unseen.size) budget = Math.max(2e5, Math.min(3e6, budget * (took > 22 ? 0.85 : 1.08)));
  last = now;
  odd = !odd;
  moveAll(took ? Math.min(0.032, took / 1000) : 0.016, now);
  if (ready()) drawUnseen(now);
  running = moving.size > 0 || unseen.size > 0;
  if (running) requestAnimationFrame(frame);
}
whenBack(() => {
  for (const life of seen) life.again();
});
const seen = new Set();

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
  if (LENGTH[name]) return life.act(name);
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

// How far a watching avatar has swayed by now.
const swayOf = (life, now) => {
  if (!sways(life)) return [0, 0, 0];
  const at = now / 1000 + life.phase;
  return [
    Math.sin(at * 0.56) * 0.07 + Math.sin(at * 1.7) * 0.02,
    Math.sin(at * 0.69) * 0.035,
    Math.sin(at * 0.46) * 0.03,
  ];
};

const poseOf = (life, now) => {
  const { turn, nod, press, character } = life;
  const lite = life.width <= LITE;
  const sway = swayOf(life, now);
  const spin = life.spun < 1 ? (1 - Math.cos(life.spun * Math.PI)) * Math.PI : 0;
  const rest = lite ? [0, 0] : REST;
  return {
    turn: [
      rest[0] * (1 - Math.min(1, Math.abs(turn.at))) + turn.at * HEAD[0] + spin + sway[0],
      rest[1] + nod.at * HEAD[1] + sway[1],
      -turn.at * 0.06 + sway[2],
    ],
    lag: [clamp(-turn.speed * 0.9 - (spin ? 4 : 0), 6), clamp(press.speed * 0.7 - nod.speed * 0.5, 5), 0],
    zoom: lite ? 1.12 : 1,
    face: faceNumbers(character.face, life.color ?? character.color, life.face, life.gaze, lite ? 1.25 : 1),
  };
};

/** Draws somebody's picture and returns what that took, in pixels. */
const paint = (life, now) => {
  if (!life.width) return 0;
  const size = life.width * (quick() ? Math.min(2, globalThis.devicePixelRatio || 1) : 1);
  draw(life.canvas, life.character, life.color, poseOf(life, now), size);
  const z = life.press.at;
  life.canvas.style.transform = z ? `scale(${1 + z * 0.13},${1 - z * 0.2})` : '';
  life.root.toggleAttribute('data-drawn', true);
  return size * size * 1.7 + EACH;
};

export class Life {
  /** The avatar's picture, who it shows, and how big it is on the page. */
  constructor(root, canvas) {
    this.root = root;
    this.canvas = canvas;
    this.state = 'idle';
    this.phase = rand(0, 9);
    this.turn = spring();
    this.nod = spring();
    this.press = spring();
    this.gaze = [0, 0];
    this.gazeTo = [0, 0];
    this.spun = 1;
    root.style.setProperty('--phase', `-${rand(0, 4).toFixed(2)}s`);
  }

  /** Who it is. Returns whether that is somebody else than before. */
  dress(character, color) {
    const other = character !== this.character;
    if (!other && color === this.color) return false;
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
    this.lookAhead();
    if (awake.has(this)) this.plan();
    this.again();
  }

  /** On screen or not, and how wide in CSS pixels. `calm` is for people who asked for less motion. */
  show(visible, calm) {
    this.visible = visible;
    this.calm = calm;
    this.root.toggleAttribute('data-off', !visible);
    if (visible) {
      seen.add(this);
      if (!calm && !awake.has(this)) this.plan();
      this.again();
    } else {
      for (const list of [seen, awake, moving, unseen]) list.delete(this);
      for (const s of [this.turn, this.nod, this.press]) s.at = s.speed = s.to = 0;
      this.canvas.style.transform = '';
    }
    if (calm) awake.delete(this);
  }
  resize(width) {
    if (width === this.width) return;
    this.width = width;
    this.again();
  }

  /** Something changed: move there, and draw. */
  again() {
    if (!this.visible || !able()) return;
    unseen.add(this);
    moving.add(this);
    run();
  }

  plan() {
    const habit = HABITS[this.state];
    const at = habit ? performance.now() + rand(...habit.wait) : Infinity;
    awake.set(this, at);
    wakeAt(at);
  }

  /** A moment: the CSS plays the body (data-act), the face follows. */
  act(name) {
    if (this.doing) return;
    this.doing = name;
    this.since = performance.now();
    this.root.dataset.act = name;
    if (name === 'twirl' && !this.calm && quick()) this.spun = 0;
    this.again();
    setTimeout(() => {
      this.doing = undefined;
      delete this.root.dataset.act;
      this.again();
    }, LENGTH[name]);
  }
  hello() {
    if (this.doing) return;
    greeted = pick(HELLOS.filter((name) => name !== greeted));
    this.act(greeted);
    this.press.speed -= 7;
  }

  /** Looks from -1 to 1 each way; the eyes go first and the head follows as far as `head` says. */
  look(x, y, head = 1) {
    this.gazeTo = [x * GAZE, y * GAZE];
    this.turn.to = x * head;
    this.nod.to = y * head;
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
  squeeze(amount) {
    this.press.to = amount;
    this.again();
  }

  /** One step of every spring and of the face. Returns whether something still moves. */
  advance(step, now) {
    const want = expression(this, now);
    const still = this.calm || !quick();
    if (still || !this.face) {
      this.face = want;
      this.gaze = still ? [0, 0] : [...this.gazeTo];
      if (still) return false;
    }
    let moved = meltFace(this, want, step);
    for (const s of [this.turn, this.nod, this.press]) moved = swing(s, step) || moved;
    if (this.spun < 1) {
      this.spun = Math.min(1, this.spun + step / 0.95);
      moved = true;
    }
    return moved;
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
