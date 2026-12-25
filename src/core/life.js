// What makes an avatar feel alive: one `Life` for each. The eyes go first, the head follows them and the body
// follows the head. loop.js says when it is somebody's turn, moments.js what happens unasked, acting.js what a
// state or a moment looks like, and plush/motion.js what a body makes of it.
//
// Time is real: a life catches up with all of it, in even ticks, however late its next picture is. What nobody
// saw for longer than that is over.
import { Faces, mood } from '../plush/face.js';
import { Body, rest, TICK, wipe } from '../plush/motion.js';
import { able, quick } from '../plush/stage.js';
import { act, ease, MOMENTS } from './acting.js';
import * as album from './album.js';
import * as loop from './loop.js';
import { forget, pick, plan, planned } from './moments.js';
import { shifts, zoom } from './page.js';

const UNASKED = ['blink', 'blinks', 'trick'];
const HELLOS = ['laugh', 'wink', 'wow', 'wave', 'laugh', 'twirl'];

// Pictures a second. Every other frame does for whatever is slow; the rest gets every frame there is.
const QUICK = 60;
const EASY = 30; // whatever is slow. Fewer than that look like stuttering, and so does anything in between
const TINY = 15; // for the smallest, who move by less than a pixel
const SWIFT = 4; // from so many pixels a second on nothing is slow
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
const CROWD = 8; // so many on a page, and the small ones keep still between their moments
const LONG = 1; // seconds that are played in full. After more than that only the last bit is.
const TAIL = 0.5;
const STALE = 0.8; // a moment that could not begin for so long does not happen
const PLACED = 300; // milliseconds a place on the page is taken for granted

const STILL = { idle: 0, working: 0.9, attention: 0.8, done: 3, sleeping: 1, error: 1 };

// Never the same hello twice in a row, by any avatar: a row of them reads as a crowd, not a chorus.
let greeted = '';

/** Everybody has its own rhythm, and keeps it: a page full of the same bot moves as one and is drawn as one. */
const phaseOf = (name) => [...name].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 900, 7) / 100;
const clock = () => (performance.now() / 1000) % 1e4;
const toggle = (root, name, on) => {
  if (root.hasAttribute?.(name) !== on) root.toggleAttribute(name, on);
};

export class Life {
  /** @type {Body | undefined} */
  #body;
  /** Its face, once it had a turn. @type {Faces | undefined} */
  face;
  /** The avatar's picture, who it shows, and how big it is on the page. */
  constructor(root, canvas) {
    this.root = root;
    this.canvas = canvas;
    this.state = 'idle';
    this.width = 0;
    this.moved = 0;
    this.quickened = 0;
    this.began = 0;
    this.played = 0;
    this.since = 0;
    this.left = 0; // time that is not a whole tick yet
    this.wait = 0; // when it may go on after a pause
    this.goes = false; // whether something about it moves
    this.melts = false;
    this.hurries = false;
    this.drawn = false; // whether there is a picture of it
    this.still = false;
    this.shut = false; // in a closed part of the page
    this.gaze = [0, 0];
    this.gazeTo = [0, 0];
    this.head = 1;
    this.eyes = [0, 0];
    this.aim = rest();
    this.twins = []; // canvases that show the same as this one
    this.followers = []; // lives that do the same, in this turn
    this.me = {}; // who plays, for acting.js
  }

  /** Its body, sewn when it has its first turn: a page that shows forty new ones at once must not wait for them. */
  get body() {
    if (!this.#body) {
      this.#body = new Body(this.character);
      this.#fit();
    }
    return this.#body;
  }

  get small() {
    return this.width <= LITE;
  }
  /** Whether it is one of many small ones, who take turns. */
  get crowded() {
    return this.width < LIST && this.state === 'idle' && loop.seen.size >= CROWD;
  }
  /** Whether its state never stands still. Small ones only move when it means something. */
  get plays() {
    if (this.calm || !quick() || !this.character) return false;
    if (this.watching) return true;
    return !this.quiet || this.state === 'working' || this.state === 'attention';
  }
  /** Whether it is too small for anybody to see it breathe, or there is no time for that. */
  get quiet() {
    if (this.width <= LITE || (this.state === 'sleeping' && this.width < BED)) return true;
    return this.state === 'idle' && (this.crowded || this.width < loop.paceNow().plan.still);
  }

  /** Whether it is touched, jumps or plays something with its whole body: worth every frame. */
  get quick() {
    return !!this.finger || !!this.near || !!MOMENTS[this.doing]?.play || this.body.airborne;
  }
  /** Whether it does something of its own, so that no twin looks like it. */
  get lively() {
    return this.quick || !!this.doing || this.melts || this.watching;
  }
  /** Pictures a second, at most. */
  get rate() {
    // Nobody follows every frame of a tiny one in a list, unless it is the one they touch.
    return this.width > LITE || this.finger || this.near ? QUICK : EASY;
  }
  /** When its next picture is due: as often as it moves far enough to be seen, and as the machine can. */
  next({ plan }, slow) {
    if (this.wait) return this.wait;
    if (this.hurries || !this.drawn) return 0;
    // A little early, because frames do not come on time.
    return this.moved + 780 / Math.min(this.needed, slow ? EASY : plan.most);
  }
  /** Pictures a second that make it smooth right now. */
  get needed() {
    const { rate } = this;
    if (this.quick) return rate;
    const swift = (this.body.flow * this.width) / 120 > SWIFT;
    if (this.width <= LITE) return swift || this.lively ? rate : TINY;
    return swift ? rate : EASY;
  }
  /** The same name for everybody who looks just the same right now, or nothing for somebody who does not. */
  key(now) {
    if (!this.face || this.still) return '';
    if (!ENDLESS.includes(this.state) || !this.plays || this.lively) this.quickened = now;
    if (now - this.quickened < ALONE) return '';
    return `${this.character.name} ${this.color} ${this.state} ${this.width}`;
  }
  /** Shows what a twin shows, so that one picture is drawn for both. */
  follow(twin, now) {
    this.moved = now;
    this.began = twin.began;
    this.left = twin.left;
    this.twin = twin;
    this.#show();
    twin.twins.push(this.canvas);
  }

  /** Who it is. Returns whether that is somebody else than before. */
  dress(character, color) {
    const other = character !== this.character;
    if (!other && color === this.color) return false;
    if (other) {
      this.#body = undefined;
      this.still ||= !!this.face;
      this.phase = phaseOf(character.name);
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
    // What has a beginning begins now. Somebody who is on its way has a bit of time to catch up with.
    const now = performance.now();
    if (!loop.moves(this)) this.moved = now;
    this.began = (ENDLESS.includes(state) ? clock() : 0) - (now - this.moved) / 1000 - this.left;
    this.lookAhead();
    if (planned(this)) plan(this);
    this.again();
  }

  /** On screen or not, and how wide in CSS pixels. `calm` is for people who asked for less motion. */
  show(visible, calm) {
    this.visible = visible;
    this.calm = calm;
    toggle(this.root, 'data-off', !visible);
    this.plain();
    if (visible) {
      loop.enter(this);
      if (!calm && !planned(this)) plan(this);
      this.again();
    } else {
      // Nobody saw how it began, so nobody will see it late.
      if (!this.still && !this.face) this.moved = performance.now();
      loop.leave(this);
      forget(this);
      this.still = true;
      this.finger = this.near = false;
    }
    if (calm) forget(this);
  }
  /** Close to the screen: gets a picture before it is needed. */
  expect(calm) {
    if (this.visible || !this.character || !able()) return;
    this.calm = calm;
    loop.near(this);
  }
  /** Stops what repeats in its badge, or lets it go on. */
  rest(on) {
    toggle(this.root, 'data-rest', on);
  }
  /** Without graphics there is still somebody: a plain round friend in the right colour. */
  plain() {
    const plain = !able();
    // An empty canvas: the friend is painted behind it.
    if (plain) this.canvas.width = this.canvas.height = 1;
    toggle(this.root, 'data-plain', plain);
  }
  #fit() {
    if (!this.#body) return;
    this.#body.roof = this.small ? -5 : -12;
    this.#body.rough = Math.max(1, 96 / (this.width || 96));
  }
  resize(width) {
    if (width === this.width) return;
    this.width = width;
    this.#fit();
    if (width && !this.drawn) this.#recall();
    this.again();
  }

  /** The page takes it off: its last picture is kept for whoever comes back. */
  part() {
    loop.part(this);
    album.shown.delete(this);
    if (!this.drawn || !this.canvas.remove || !able()) return;
    album.keep(this);
    this.drawn = false;
  }
  /** Back on the page, perhaps without its canvas: somebody else may show that by now. */
  arrive() {
    const { canvas, root } = this;
    if (canvas.parentNode === root || !root.prepend) return;
    this.drawn = album.release(canvas);
    if (!this.drawn) {
      this.canvas = canvas.cloneNode();
      this.width = 0; // measured anew, and then somebody else's picture will do
    }
    root.prepend(this.canvas);
    if (this.drawn) this.#show();
    else toggle(root, 'data-drawn', false);
  }
  /** A picture from before, or one of somebody just like it, until there is one of its own. */
  #recall() {
    const picture = album.take(this);
    if (picture) {
      this.canvas.replaceWith(picture);
      this.canvas = picture;
    }
    if (picture || album.copy(this)) this.#show();
  }
  #show() {
    this.drawn = true;
    album.shown.add(this);
    toggle(this.root, 'data-drawn', true);
  }

  /** Something changed: move there, and draw at once. */
  again() {
    this.#stir();
    this.hurries = true;
  }
  /** Something about it wants to move. What it did not do while it stood still took no time to watch. */
  #stir() {
    if (!this.visible || !able()) return;
    if (!loop.stir(this)) return;
    const now = performance.now();
    if (this.face) this.skip((now - this.moved) / 1000);
    this.moved = now - 1000 * TICK;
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
    this.#endIn(MOMENTS[name].long);
  }
  #endIn(seconds) {
    this.over = setTimeout(() => {
      // It has its turn in a moment, and takes its time then.
      const late = (performance.now() - this.since) / 1000;
      if (quick() && this.visible && !this.played && late < MOMENTS[this.doing].long + STALE) this.#endIn(0.2);
      else if (quick() && loop.moves(this) && this.played < MOMENTS[this.doing].long && late < 5) this.#endIn(0.2);
      else {
        this.#end();
        this.again();
      }
    }, seconds * 1000);
  }
  #end() {
    clearTimeout(this.over);
    this.doing = undefined;
    delete this.root.dataset.act;
  }
  hello() {
    if (this.doing && !UNASKED.includes(this.doing)) return;
    greeted = pick(HELLOS.filter((one) => one !== greeted));
    this.act(greeted);
  }

  /** Looks from -1 to 1 each way; the eyes go first and the head follows as far as `head` says. */
  look(x, y, head = 1) {
    this.pointer = undefined;
    this.#turn(x, y, head);
    this.#stir();
  }
  #turn(x, y, head) {
    this.gazeTo[0] = x * GAZE;
    this.gazeTo[1] = y * GAZE;
    this.head = head;
  }
  lookAhead() {
    this.look(0, 0);
  }
  /** Looks at a point on the page. The further away it is, the more the eyes do and the less the head. */
  lookAt(px, py) {
    this.pointer = { x: px, y: py };
    this.#stir();
  }
  /** A finger on it, at a point on the page, or off it again. */
  touch(down, px = 0, py = 0) {
    const pressed = down !== !!this.finger;
    this.finger = down;
    this.press = { down, x: px, y: py };
    if (pressed) this.again();
    else this.#stir();
  }
  /** Where it is on the page. Asked for once in a while, never while the page scrolls. */
  #place(now) {
    const { box } = this;
    if (box && box.shifts === shifts && now - box.read < PLACED && now >= box.read) return box;
    const { left, top, width, height } = this.root.getBoundingClientRect();
    this.box = { x: left + width / 2, y: top + height / 2, width, shifts, read: now };
    return this.box;
  }
  /** Finds what it looks at and where it is touched: everything it has to read from the page. */
  locate(now) {
    const { pointer, press } = this;
    if (pointer) this.#face(pointer, this.#place(now));
    if (press) this.#feel(press, press.down ? this.#place(now) : { x: 0, y: 0, width: 1 });
    this.pointer = this.press = undefined;
  }
  /** Turns to a place on the page. */
  #face(pointer, box) {
    if (!box.width) return;
    const x = pointer.x - box.x;
    const y = pointer.y - box.y;
    const far = Math.hypot(x, y) || 1;
    const reach = Math.min(1, far / (box.width * 0.6));
    const head = far > box.width * 2 ? Math.max(0.45, 1 - far / 1600) : 1;
    this.#turn((x / far) * reach, (y / far) * reach, head);
  }
  /** Gives way to a finger, or comes back from it. */
  #feel(press, box) {
    const unit = 120 / (box.width || 1) / this.zoom;
    this.body.touch((press.x - box.x) * unit, (press.y - box.y) * unit - 1, Body.away(this.width), press.down);
  }

  get zoom() {
    const born = this.doing === 'pop' ? 0.62 + 0.38 * ease(this.played / 0.22) : 1;
    // A small picture has no room to spare, except for whoever needs it to spread its arms.
    return (this.small ? 1.1 * Math.max(0.92, Math.min(1, 55 / this.body.span)) : 1) * born;
  }

  /** What is wanted of the body now: the state, a moment on top, and where it looks. */
  #want(step, state = this.state) {
    const { body, character, me } = this;
    const aim = wipe(this.aim);
    me.motion = character.motion;
    me.resting = character.resting;
    me.small = this.quiet;
    me.body = body;
    me.phase = this.phase;
    me.step = step;
    me.waves = body.waves;
    me.now = this.began;
    act(state, aim, this.began, me);
    if (this.doing && MOMENTS[this.doing].play) {
      me.now = this.played;
      MOMENTS[this.doing].play(aim, this.played, me);
    }
    if (state === 'sleeping') aim.body[1] += REST;
    else this.#watch(aim);
    // There is no room to come closer in a small picture.
    if (this.small) aim.z = Math.min(0, aim.z);
    body.give(aim);
    // Looking up, being startled and being pushed add up, but a neck only goes so far.
    const nods = aim.head[0] + aim.body[0];
    aim.head[0] += BACK * Math.tanh(nods / BACK) - nods;
    return aim;
  }

  /** Turns the head to where the eyes look, and the body to where the head already is. */
  #watch(aim) {
    const x = (this.gaze[0] / GAZE) * this.head;
    const y = (this.gaze[1] / GAZE) * this.head;
    const [nod, yaw] = this.body.head;
    aim.head[1] += x * HEAD[0];
    aim.head[0] += y * HEAD[1];
    aim.body[1] += REST * (1 - Math.min(1, Math.abs(x))) + (yaw.at / HEAD[0]) * CHEST[0] * Math.abs(x);
    aim.body[0] += (nod.at / HEAD[1]) * CHEST[1] * Math.abs(y);
    if (this.near) for (const side of aim.ear) side[0] += 0.22;
  }

  /** The face it should wear now. Two blinks are one long one with the eyes open in the middle. */
  #expression(played) {
    const between = this.doing === 'blinks' && played > 0.13 && played < 0.25;
    return mood(this.state, between ? undefined : this.doing);
  }
  /** Takes the face and the eyes a tick closer to where they should be. */
  #melt() {
    const { face, gaze, gazeTo } = this;
    this.melts = face.near(this.#expression(this.played));
    for (let i = 0; i < 2; i++) {
      if (Math.abs(gazeTo[i] - gaze[i]) < 0.02) gaze[i] = gazeTo[i];
      else {
        this.melts = true;
        gaze[i] += (gazeTo[i] - gaze[i]) * EYES;
      }
    }
  }
  #tick() {
    this.began += TICK;
    if (this.doing) {
      this.played += TICK;
      if (this.played >= MOMENTS[this.doing].long) this.#end();
    }
    this.#melt();
    this.goes = this.body.move(TICK, this.#want(TICK));
  }

  /** Time that nobody sees. Whatever would have happened in it is over. */
  skip(seconds) {
    this.began += seconds;
    if (this.doing && this.played) {
      this.played += seconds;
      if (this.played >= MOMENTS[this.doing].long) this.#end();
    }
  }
  /** Goes on after a pause: from where it stands to what is on now, softly and not all at once. */
  resume(now, within) {
    const gone = (now - this.moved) / 1000;
    if (!this.face || gone < within / 1000) return;
    this.skip(gone);
    this.body.relax();
    this.moved = now;
    this.left = 0;
    if (!this.finger && !this.near) this.wait = now + Math.random() * within;
  }

  /** Lets `step` seconds pass, all of them. Returns whether something still moves. */
  advance(step, now) {
    this.locate(now);
    if (this.twin) {
      this.body.become(this.twin.body);
      this.twin = undefined;
    }
    this.moved = now;
    this.wait = 0;
    this.hurries = false;
    if (this.calm || !quick()) return this.#pose(step, now);
    if (this.doing && !this.played && now - this.since > STALE * 1000) this.#end();
    this.#passes(step);
    // To the nearest one: a clock that is a little early now and late then would stop it for a frame and hurry it after.
    const ticks = Math.max(0, Math.round(this.left / TICK));
    this.left -= ticks * TICK;
    for (let i = 0; i < ticks; i++) this.#tick();
    return this.goes || this.melts || !!this.doing;
  }
  /** Takes in how much time went by. Somebody new begins now, however long it took to get here. */
  #passes(step) {
    if (this.face && !this.still && step <= LONG) {
      this.left += step;
      return;
    }
    const late = !!this.face && !this.still;
    if (this.still || late) this.skip(late ? step - TAIL : step);
    this.still = false;
    this.#settle();
    if (late) this.left = TAIL;
  }
  /** Is there at once. */
  #settle() {
    this.face ??= new Faces();
    this.face.wear(this.#expression(this.played));
    this.gaze[0] = this.gazeTo[0];
    this.gaze[1] = this.gazeTo[1];
    this.left = 0;
    this.body.settle(this.#want(0));
    // The body turns after the head, which had not turned yet.
    this.body.settle(this.#want(0));
  }
  /**
   * A pose from the middle of what the state plays, for a machine that is too slow to move. For people who want no
   * motion the body stays as it is, and only the face changes.
   */
  #pose(step, now) {
    this.played += step;
    this.face ??= new Faces();
    this.face.wear(this.#expression((now - this.since) / 1000));
    this.gaze[0] = this.gaze[1] = 0;
    const began = this.began + step;
    this.began = this.calm ? 0 : STILL[this.state];
    this.body.settle(this.#want(0, this.calm ? 'idle' : this.state));
    this.began = began;
    this.melts = false;
    return false;
  }

  /** How many device pixels to one of the page. */
  get dots() {
    if (!quick()) return 1;
    // Phones have three. Somebody big looks the same with fewer, until a page is zoomed in.
    const most = zoom > 1 ? CLOSE / this.width : Math.min(3, ENOUGH / this.width);
    return Math.min(this.width < HAIRY || !loop.lavish() ? own() : Math.max(2, own()), Math.max(2, most));
  }
  /** How many times more those are than the screen has. */
  get spare() {
    return Math.max(1, this.dots / own());
  }
  /** Everything its picture is drawn from, at this level (see pace.js), for somebody who moves or stands still. */
  picture(level = 0, goes = true) {
    const { canvas, character, color, face, gaze, eyes, small, body, dots } = this;
    const pose = body.pose(Body.away(this.width));
    // The body is turned a little and the eyes look at you, so they go the other way.
    eyes[0] = gaze[0] - (body.body[1].at + body.head[1].at - (gaze[0] / GAZE) * 0.6) * 2.4;
    eyes[1] = gaze[1];
    face.numbers(pose, character.face, color ?? character.color, eyes, small ? 1.25 : 1);
    pose.zoom = this.zoom;
    this.#show();
    const twins = this.twins;
    this.twins = [];
    const works = this.quick || this.state === 'working' || this.state === 'attention';
    return {
      canvases: [canvas, ...twins],
      character,
      color,
      size: this.width * dots,
      level,
      over: this.spare,
      brisk: dots > 1.4 && goes && this.plays && works,
      pose,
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
const EYES = 1 - Math.exp(-20 * TICK);
const ENOUGH = 540; // device pixels that do for an avatar on a screen with three to one of the page,
const CLOSE = 1000; // and for one that somebody zoomed in on
// From here on hairs show, and a screen with one pixel to one of the page gets twice as many: they are smooth, and there
// is more to see when the picture is enlarged.
const HAIRY = 40;
const own = () => (globalThis.devicePixelRatio || 1) * zoom;

const watchers = new Set();
const onMove = ({ clientX, clientY }) => {
  for (const life of watchers) life.lookAt(clientX, clientY);
};
