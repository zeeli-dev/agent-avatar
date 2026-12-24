// A toy that weighs something. `Body` holds one avatar's springs: where it stands, how it leans, how far it
// sank into itself, how its head and every limb hang. acting.js says what it wants (an aim); the springs get
// it there, late and a little too far, the way stuffing does. `pose` turns that into the shader's numbers.
//
// Units: 120 to the box, y down, seconds, radians. A turn is [nod, yaw, roll]: down, to the right, clockwise.
import { placed } from './face.js';
import { add, cross, length, rigFor, unit } from './rig.js';
import { TILT } from './shaders.js';

const TAU = Math.PI * 2;
const STEP = 1 / 120;
const CALM = 1 / 60; // enough for somebody who only breathes
const GRAVITY = 560;
const FINGER = 13; // how wide a fingertip is, and how deep it goes
const DEEP = 7;
const SQUASH = 0.065; // the most its height ever changes. Stuffing gives a little; the rest is tilt and weight.
const MOST = 1.35; // how far a limb turns on its joint
const NONE = [0, 0, 0];

// How somebody is stuffed. Springs are [swings a second, how soon they stop]: low numbers are heavy and soft.
// `jump` is how high it hops, `soft` how much a finger dents it, `base` how far from its middle it stands: that
// is the edge it tips over. `limp` is how far its ears can hang.
const BUILDS = {
  hop: { leg: [3.4, 0.5], turn: [1.6, 0.6], head: [2.3, 0.5], limb: [2.8, 0.3], belly: [3.2, 0.35], jump: 23 },
  waddle: { leg: [3.1, 0.52], turn: [1.3, 0.6], head: [2.1, 0.5], limb: [2.7, 0.3], belly: [3, 0.35], jump: 17 },
  heavy: { leg: [2.8, 0.7], turn: [0.9, 0.75], head: [1.5, 0.65], limb: [2.1, 0.36], belly: [2.5, 0.4], jump: 10 },
  rock: { leg: [3, 0.52], turn: [1.2, 0.45], head: [1.9, 0.5], limb: [2.5, 0.3], belly: [3, 0.35], jump: 17, base: 15 },
  wobble: { leg: [2.6, 0.34], turn: [1.3, 0.42], head: [1.8, 0.34], limb: [2.4, 0.24], belly: [2.2, 0.16], jump: 19 },
  float: { leg: [2.6, 0.5], turn: [0.9, 0.62], head: [1.5, 0.55], limb: [1.8, 0.28], belly: [2.2, 0.3], jump: 14 },
  flutter: { leg: [3.2, 0.5], turn: [1.4, 0.58], head: [2.2, 0.52], limb: [3.2, 0.34], belly: [3.2, 0.35], jump: 16 },
  stiff: {
    leg: [5, 0.6],
    turn: [2, 0.24],
    head: [3.6, 0.5],
    limb: [5.5, 0.18],
    belly: [8, 0.8],
    jump: 15,
    soft: 0.06,
    base: 24,
    limp: 0.15,
  },
};
const SWING = { arm: 1, ear: 1.15, wing: 0.9, tail: 0.75, foot: 1.7, hang: 0.9, rotor: 3 };

const clamp = (v, most) => Math.max(-most, Math.min(most, v));
const spring = () => ({ at: 0, speed: 0 });
const pull = (s, to, [often, stops], dt) => {
  const w = often * TAU;
  s.speed += (w * w * (to - s.at) - 2 * stops * w * s.speed) * dt;
  s.at += s.speed * dt;
};
// Two blades look the same after half a turn, and a small angle is all the shader takes.
const around = (angle) => angle - Math.PI * Math.round(angle / Math.PI);
const busy = (s, to, enough) => Math.abs(s.at - to) > enough || Math.abs(s.speed) > enough * 6;
const at = (list) => list.map((s) => s.at);
const turnBy = (w, v) => {
  const a = length(w);
  if (a < 1e-5) return v;
  const k = w.map((x) => x / a);
  const [s, c] = [Math.sin(a), Math.cos(a)];
  const along = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c);
  return add(
    add(
      v.map((x) => x * c),
      cross(k, v),
      s,
    ),
    k,
    along,
  );
};
const smooth = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A turn the way the shader wants it: as long as the tangent of half its angle. */
const halves = (w) => {
  const a = length(w);
  return a < 1e-5 ? w : w.map((v) => (v * Math.tan(a / 2)) / a);
};

/** Turn left or right, then nod, then roll: three columns. */
const turned = ([nod, yaw, roll]) =>
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ].map((v) => turnBy([0, 0, roll], turnBy([-nod, 0, 0], turnBy([0, yaw, 0], v))));
const out = (m, v) =>
  add(
    add(
      m[0].map((x) => x * v[0]),
      m[1],
      v[1],
    ),
    m[2],
    v[2],
  );
const into = (m, v) => m.map((column) => column[0] * v[0] + column[1] * v[1] + column[2] * v[2]);

/** What somebody wants to do with every part of itself. acting.js changes it, the springs follow. */
export const rest = () => ({
  x: 0,
  z: 0,
  lift: 0,
  puff: 0,
  tall: 0,
  spin: 0,
  body: [0, 0, 0],
  head: [0, 0, 0],
  // Where a limb is held, left and right: up, out to the side, to the front.
  arm: [
    [0, 0, 0],
    [0, 0, 0],
  ],
  ear: [
    [0, 0, 0],
    [0, 0, 0],
  ],
  wing: [
    [0, 0, 0],
    [0, 0, 0],
  ],
  tail: [
    [0, 0, 0],
    [0, 0, 0],
  ],
  foot: [
    [0, 0, 0],
    [0, 0, 0],
  ],
  rotor: 0, // turns a second, for those who have one
});

export class Body {
  constructor(character) {
    this.rig = rigFor(character);
    this.build = { soft: 1, base: 10, limp: 1, ...BUILDS[character.motion] };
    const face = placed(character.face);
    this.soles = Math.min(110, this.rig.high[1] - 1);
    this.face = [face.x, face.y, 0];
    this.neck = [Math.min(this.soles - 6, (face.mouth || face.y + 16) + 32), (face.mouth || face.y + 14) + 2];
    // Somebody without a neck turns with its whole body: a short one would only shear.
    this.supple = smooth(10, 28, this.neck[0] - this.neck[1]);
    this.middle = [face.x === 60 ? 60 : 60 + (face.x - 60) * 0.6, 0];
    this.hips = Math.max(26, this.soles - (face.mouth || face.y + 14) - 2);
    for (const name of ['x', 'z', 'lift', 'puff', 'tall']) this[name] = spring();
    for (const name of ['body', 'head', 'trail']) this[name] = [spring(), spring(), spring()];
    this.belly = [spring(), spring()];
    this.poke = { ...spring(), to: 0, place: NONE, goal: NONE, way: [0, 0, 1] };
    this.hard = this.rig.hard.map(([at, wide]) => ({ at, wide }));
    this.limbs = this.rig.limbs.map((limb) => ({
      ...limb,
      share: smooth(this.neck[0], this.neck[1], limb.root[1]),
      swing: [spring(), spring(), spring()],
      hz: this.build.limb[0] * SWING[limb.kind] * Math.max(0.6, Math.min(1.5, Math.sqrt(13 / limb.long))),
    }));
    // How far to the side its arms or wings can get.
    const arms = this.limbs.filter(({ kind }) => kind === 'arm' || kind === 'wing');
    this.span = Math.max(0, ...arms.map(({ root, far }) => Math.abs(root[0] - 60) + far));
    this.legs = { phase: '', left: 0, high: 0 };
    this.spin = 0;
    this.roof = -12; // the top of the picture: nobody jumps out of it
    this.aim = rest();
    this.left = 0;
  }

  /** Crouches, pushes off and flies: `high` units, as far as this build can. */
  jump(share = 1) {
    if (this.lift.at > 1 && this.aim.lift <= 0) return;
    const room = this.rig.low[1] - this.roof - Math.max(0, this.aim.lift);
    this.legs = { phase: 'crouch', left: 0.13, high: Math.max(3, Math.min(this.build.jump * share, room)) };
  }

  /** Let go of in the air, this high. */
  drop(high) {
    Object.assign(this.lift, { at: high, speed: 0 });
    this.legs.phase = 'air';
  }

  #legs(dt) {
    const { legs } = this;
    if (legs.phase === 'crouch') this.#crouch(dt);
    if (legs.phase === 'push') this.#pushOff(dt);
    else if (legs.phase === 'air') this.#fly(dt);
    else if (!legs.phase) this.#stand(dt);
  }
  #crouch(dt) {
    const { lift, legs, aim } = this;
    pull(lift, aim.lift - 4 - legs.high * 0.22, [4.2, 0.85], dt);
    legs.left -= dt;
    if (legs.left > 0) return;
    const speed = Math.sqrt(2 * GRAVITY * legs.high);
    Object.assign(legs, { phase: 'push', force: (speed * speed) / (2 * Math.max(3, aim.lift - lift.at)), speed });
  }
  #pushOff(dt) {
    const { lift, legs, aim } = this;
    lift.speed += legs.force * dt;
    lift.at += lift.speed * dt;
    if (lift.at >= aim.lift || lift.speed > legs.speed * 1.2) legs.phase = 'air';
  }
  #fly(dt) {
    const { lift, legs, aim } = this;
    lift.speed -= GRAVITY * dt;
    lift.at += lift.speed * dt;
    if (lift.at <= aim.lift && lift.speed < 0) legs.phase = '';
  }
  /** Somebody who hovers hangs on a slow spring, and falls when it stops doing so. */
  #stand(dt) {
    const { lift, legs, aim } = this;
    const falls = this.aloft && aim.lift <= 0;
    this.aloft = aim.lift > 0;
    if (falls) legs.phase = 'air';
    else pull(lift, aim.lift, this.aloft ? [1.1, 0.5] : this.build.leg, dt);
  }
  get #hover() {
    return this.aloft || this.legs.phase === 'air' ? Math.max(0, this.lift.at) : 0;
  }

  /** The room: three columns that turn, and what to add. */
  #room() {
    const [nod, yaw, roll] = at(this.body);
    const turn = turned([nod, yaw + this.spin, roll]);
    const hover = this.#hover;
    const [x, z] = this.middle;
    // It tips over the edge it leans on, and turns around its middle once it is in the air.
    const stands = 1 - Math.min(1, hover / 8);
    const edge = [clamp(roll / 0.05, 1), 0, clamp(nod / 0.05, 1)].map((v) => v * this.build.base * stands);
    const foot = [x + edge[0], this.soles - 40 * (1 - stands), z + edge[2] * 0.8];
    const hinge = add([x, foot[1], z], into(turned([0, yaw + this.spin, 0]), [edge[0], 0, edge[2] * 0.8]));
    // Somebody whose face is not in the middle takes a step to the side as it goes round.
    const aside = (60 - x) * (1 - Math.cos(this.spin));
    return {
      turn,
      move: add([foot[0] + this.x.at + aside, foot[1] - hover, foot[2] + this.z.at], out(turn, hinge), -1),
    };
  }
  /** How far down into itself it is, less than nothing when it is stretched. Never more than stuffing gives. */
  get #sunk() {
    const { at, speed } = this.lift;
    const most = SQUASH * (this.soles - this.rig.low[1]) * Math.min(1, this.build.soft * 3);
    const raw =
      (this.#hover ? -Math.min(1.5, Math.abs(speed) * 0.012) * Math.min(1, at / 4) : -at * 0.7) - this.tall.at;
    return most * Math.tanh(raw / most);
  }
  /** How much wider it is, for what it lost in height. */
  get #wide() {
    return this.#sunk * 0.006 + this.puff.at;
  }
  /** What the finger does at a point of the toy as it was sewn: pushed in here, and out around it. */
  #dent(p) {
    const { at: deep, place, way } = this.poke;
    const q = add(p, place, -1);
    const r = (length(q) / FINGER) ** 2;
    const from = unit(add(p, [this.middle[0], 60, this.middle[1]], -1));
    return add(
      way.map((v) => v * deep * Math.exp(-r)),
      from,
      -Math.abs(deep) * 0.16 * r * Math.exp(-r * 0.6),
    );
  }
  /** How something hard goes along with that: moved, and turned as the skin under it slopes. */
  #carried(p) {
    const { at: deep, place, way } = this.poke;
    const q = add(p, place, -1);
    const slope = q.map((v) => (v * -2 * Math.exp(-((length(q) / FINGER) ** 2))) / FINGER ** 2);
    return { slid: this.#dent(p), tipped: cross(slope, way).map((v) => clamp(v * deep, 0.16)) };
  }
  /** Where a point of the toy is before it is turned: dented, sunk, and bent at the neck. */
  #bent(p, share = smooth(this.neck[0], this.neck[1], p[1])) {
    const [mx, mz] = this.middle;
    const sunk = this.#sunk;
    const [x, y, z] = Math.abs(this.poke.at) > 0.05 ? add(p, this.#dent(p), -1) : p;
    const high = this.soles - y;
    const bulge = 1 / (1 + 11 * (high / (this.soles - this.rig.low[1]) - 0.34) ** 2);
    const [bx, bz] = at(this.belly).map((v) => v * bulge);
    const wide = 1 + this.#wide * bulge;
    const low = [mx + (x - mx) * wide + bx, y + sunk * smooth(3, this.hips, high), mz + (z - mz) * wide + bz];
    const pivot = [mx, this.neck[0], mz];
    const [nod, yaw, roll] = at(this.head);
    return add(turnBy([-nod * share, yaw * share, roll * share], add(low, pivot, -1)), pivot);
  }
  /** Where a point of the toy is in the room, without the swing of its limb. */
  #place(p, room, share) {
    return add(out(room.turn, this.#bent(p, share)), room.move);
  }

  /** How the body is held. Down on its feet it leans over them, and straightens as it pushes off. */
  get #leans() {
    const [nod, yaw, roll] = this.aim.body;
    return [nod + Math.max(0, Math.min(9, -this.lift.at)) * 0.018, yaw, roll];
  }

  #step(dt) {
    const { build, aim } = this;
    const before = [this.x.speed, this.lift.speed, this.z.speed];
    const calm = this.poke.at > 1 ? 1.6 : 1;
    pull(this.x, aim.x, build.turn, dt);
    pull(this.z, aim.z, build.turn, dt);
    pull(this.puff, aim.puff, [3, 0.6], dt);
    pull(this.tall, aim.tall, [2.2, 0.45], dt);
    for (const [i, to] of this.#leans.entries()) pull(this.body[i], to, [build.turn[0] * calm, build.turn[1]], dt);
    this.#legs(dt);
    this.spin = aim.spin;
    const [ax, up, az] = [this.x.speed, this.lift.speed, this.z.speed].map((v, i) => clamp((v - before[i]) / dt, 1500));
    // The head stays behind when the feet go, and drops forward when they stop.
    const drag = [-az * 0.035 + up * 0.009, 0, -ax * 0.035];
    for (const i of [0, 1, 2]) {
      this.head[i].speed += drag[i] * dt;
      pull(this.head[i], aim.head[i], build.head, dt);
    }
    for (const [i, a] of [ax, az].entries()) {
      this.belly[i].speed -= a * 0.5 * build.soft * dt;
      pull(this.belly[i], 0, build.belly, dt);
      this.belly[i].at = clamp(this.belly[i].at, 3);
    }
    this.#finger(dt);
    this.#hang(dt);
  }

  #finger(dt) {
    const { poke } = this;
    pull(poke, poke.to, poke.to ? [6.5, 0.6] : [3, 0.2], dt);
    poke.place = add(poke.place, add(poke.goal, poke.place, -1), 1 - Math.exp(-16 * dt));
  }

  /** Every limb is a pendulum: it feels the place where it is sewn on being pulled away. */
  #hang(dt) {
    const room = this.#room();
    const down = into(room.turn, [0, GRAVITY, 0]);
    for (const limb of this.limbs) {
      const torque = this.#torque(limb, room, down, dt);
      if (limb.kind === 'rotor') limb.swing[1].at = around(limb.swing[1].at + this.aim.rotor * TAU * dt);
      else this.#swing(limb, torque, dt);
    }
    const wind = into(room.turn, [this.x.speed, -this.lift.speed, this.z.speed]);
    const twist = (this.body[1].speed + this.head[1].speed) * 34 + (this.spinning ?? 0) * 34;
    for (const [i, v] of [wind[0] + twist, wind[1], wind[2]].entries())
      pull(this.trail[i], clamp(-v * 0.022, 2.6), [4, 0.4], dt);
  }
  /** How hard a limb is turned by its weight, and by where its joint is going. */
  #torque(limb, room, down, dt) {
    const here = this.#place(add(limb.root, limb.way, limb.long), room, limb.share);
    const speed = limb.here ? add(here, limb.here, -1).map((v) => v / dt) : NONE;
    const pushed = limb.here ? add(speed, limb.speed, -1).map((v) => clamp(-v / dt, 1600)) : NONE;
    Object.assign(limb, { here, speed });
    const force = add(into(room.turn, pushed), [down[0], down[1] - GRAVITY, down[2]], 0.8);
    return cross(limb.way, force).map((v) => (v / limb.long) * 0.62);
  }
  #swing(limb, torque, dt) {
    const to = this.#held(limb);
    for (const [i, s] of limb.swing.entries()) {
      s.speed += torque[i] * dt;
      pull(s, to[i], [limb.hz, this.build.limb[1]], dt);
      if (Math.abs(s.at) > MOST) [s.at, s.speed] = [clamp(s.at, MOST), s.speed * 0.5];
    }
  }
  #held({ kind, side, way }) {
    if (!this.aim[kind]?.length) return NONE;
    const [up, to, front] = this.aim[kind][side > 0 ? 1 : 0];
    const limp = kind === 'ear' ? this.build.limp : 1;
    // An arm that is up already has nowhere to go but into the head.
    const more = kind === 'arm' && up > 0 ? Math.max(0.15, Math.min(1.3, 0.8 + way[1])) : 1;
    const held = [to * (side || 1), -up * more, front];
    return cross(
      way,
      held.map((v) => v * limp),
    );
  }

  /** Lets `seconds` pass. Returns whether anything still moves. */
  move(seconds, aim) {
    // All the way round is where it began.
    if (this.aim.spin - aim.spin > 4) this.aim.spin -= TAU;
    const spin = aim.spin - this.aim.spin;
    this.spinning = seconds ? spin / seconds : 0;
    const from = this.aim.spin;
    this.aim = aim;
    this.left += seconds;
    const each = this.busy ? STEP : CALM;
    const steps = Math.floor(this.left / each + 1e-6);
    this.left -= steps * each;
    for (let i = 1; i <= steps; i++) {
      aim.spin = from + (spin * i) / steps;
      this.#step(each);
    }
    return this.#moves();
  }
  /** Whether it jumps, falls or gives way to a finger. */
  get airborne() {
    return !!this.legs.phase || Math.abs(this.poke.at) > 0.1;
  }
  /** Whether something fast is going on: a jump, a finger, a head that turns. */
  get busy() {
    const fast = [...this.body, ...this.head].some((s) => Math.abs(s.speed) > 0.35);
    return fast || this.airborne || Math.abs(this.lift.speed) > 8;
  }
  #moves() {
    const { aim } = this;
    const leans = this.#leans;
    const turns = [...this.body.map((s, i) => [s, leans[i]]), ...this.head.map((s, i) => [s, aim.head[i]])];
    return (
      !!this.legs.phase ||
      !!aim.rotor ||
      busy(this.lift, aim.lift, 0.04) ||
      busy(this.poke, this.poke.to, 0.04) ||
      length(add(this.poke.goal, this.poke.place, -1)) > 0.1 ||
      turns.some(([s, to]) => busy(s, to, 0.0015)) ||
      [this.x, this.z, ...this.belly, ...this.trail].some((s, i) => busy(s, [aim.x, aim.z][i] ?? 0, 0.03)) ||
      this.limbs.some((limb) => limb.swing.some((s) => Math.abs(s.speed) > 0.025))
    );
  }

  /** Takes over how another one of the same character stands and moves. */
  become(other) {
    const { rig, build, face, neck, hard, limbs, ...now } = other;
    Object.assign(this, structuredClone(now));
    for (const [i, { swing, here, speed }] of limbs.entries())
      Object.assign(this.limbs[i], { swing: structuredClone(swing), here, speed });
  }

  /** Is there at once, without a movement: for a picture that stands still. */
  settle(aim) {
    this.aim = aim;
    this.spin = 0;
    const set = (s, v) => Object.assign(s, { at: v, speed: 0 });
    for (const name of ['x', 'z', 'lift', 'puff', 'tall']) set(this[name], aim[name]);
    for (const i of [0, 1, 2]) {
      set(this.body[i], aim.body[i]);
      set(this.head[i], aim.head[i]);
      set(this.trail[i], 0);
    }
    for (const s of this.belly) set(s, 0);
    set(this.poke, 0);
    this.poke.to = 0;
    this.legs.phase = '';
    this.aloft = aim.lift > 0;
    for (const limb of this.limbs) {
      for (const [i, v] of this.#held(limb).entries()) set(limb.swing[i], v);
      limb.here = undefined;
    }
  }

  /** Where the camera is, for somebody drawn this small or large. The smaller, the closer. */
  static away = (width) => (width <= 40 ? 210 : 285);

  /** A finger at x, y on the picture (units from its middle) finds the skin under it and pushes, or lets go. */
  touch(x, y, away, down) {
    const { poke } = this;
    if (!down) {
      poke.to = 0;
      return;
    }
    const tilt = (v) => turnBy([TILT, 0, 0], v);
    const room = this.#room();
    const eye = into(room.turn, add(add(tilt([0, 0, away]), [60, 60, 0]), room.move, -1));
    const ray = into(room.turn, unit(tilt([x, y, -away])));
    let [best, place] = [1e3, NONE];
    for (let t = away - 70, i = 0; i < 40 && t < away + 60; i++) {
      const p = this.#sewn(add(eye, ray, t));
      const d = this.rig.far(p);
      if (d < best) [best, place] = [d, p];
      if (d < 0.4) break;
      t += Math.max(d * 0.8, 1);
    }
    const slope = unit([0, 1, 2].map((i) => this.rig.far(place.map((v, j) => v + (i === j))) - best));
    if (best > 1) place = add(place, slope, -best);
    if (poke.at < 0.5) poke.place = place;
    poke.goal = place;
    poke.way = unit(
      add(
        slope.map((v) => v * 0.65),
        ray,
        -0.5,
      ),
    );
    poke.to = DEEP * Math.max(0.3, this.build.soft);
  }
  /** What a finger does to the rest of it: it is pushed over, turns under the touch, and its head tips away. */
  give(aim) {
    this.#push(aim);
    for (const [i, turn] of aim.head.entries()) {
      aim.head[i] = turn * this.supple;
      aim.body[i] += turn * (1 - this.supple);
    }
  }
  #push(aim) {
    const { at: deep, way, place, to } = this.poke;
    if (Math.abs(deep) < 0.05 && !to) return;
    const d = deep / (DEEP * Math.max(0.3, this.build.soft));
    const high = smooth(this.soles - 10, this.face[1] - 12, place[1]);
    const side = (place[0] - this.middle[0]) / 34;
    const push = into(turned([0, -at(this.body)[1], 0]), way).map((v) => -v * d);
    aim.x += push[0] * 4;
    aim.z += push[2] * 4;
    aim.lift += Math.max(0, push[1]) * -2.5 * (aim.lift > 0 ? 0.5 : 1);
    aim.body[0] += push[2] * high * 0.13;
    aim.body[1] += side * 0.1 * d;
    aim.body[2] += push[0] * high * 0.17;
    aim.head[0] += push[2] * high * 0.12;
    aim.head[1] += side * 0.05 * d;
    aim.head[2] += push[0] * high * 0.16;
  }
  /** Where a point of the toy as it stands was sewn: the way back from #place. */
  #sewn(p) {
    const pivot = [this.middle[0], this.neck[0], this.middle[1]];
    const share = smooth(this.neck[0], this.neck[1], p[1]);
    const [nod, yaw, roll] = at(this.head);
    const q = add(turnBy([nod * share, -yaw * share, -roll * share], add(p, pivot, -1)), pivot);
    return [q[0], q[1] - this.#sunk * smooth(3, this.hips, this.soles - q[1]), q[2]];
  }

  /** The numbers the shader reads. */
  pose(away) {
    const { turn, move } = this.#room();
    const [nod, yaw, roll] = at(this.head);
    const sunk = this.#sunk;
    const tall = this.soles - this.rig.low[1];
    const wide = this.#wide;
    const poked = Math.abs(this.poke.at) > 0.05;
    const near = ({ at: place, wide: w }) => length(add(place, this.poke.place, -1)) < FINGER * 1.8 + w * 1.7;
    const hard = poked ? this.hard.filter(near).map((one) => ({ ...one, ...this.#carried(one.at) })) : [];
    const seats = Array.from({ length: 8 }, (_, slot) => this.limbs.find((limb) => limb.slot === slot));
    const swing = seats.map((limb) => (limb ? halves(at(limb.swing)) : NONE));
    const root = seats.map((limb) => limb?.root ?? NONE);
    const joint = seats.map((limb) => (limb ? this.#bent(limb.root, limb.share) : NONE));
    const bent = seats.map((limb) => limb?.share ?? 0);
    const join = seats.map((limb) => limb?.soft ?? 1);
    const long = seats.map((limb) => (limb?.far ?? 0) + 6);
    const high = this.soles - this.face[1];
    const slope = ((t) => 6 * t * (1 - t))(Math.max(0, Math.min(1, (high - 3) / (this.hips - 3)))) / (this.hips - 3);
    const middle = 1 / (1 + 11 * (high / tall - 0.34) ** 2);
    const facing = out(turn, turnBy([-nod, yaw, roll], [0, 0, 1]));
    const reach = 13 + Math.abs(nod) * 30 + Math.abs(roll) * 30;
    const bend = Math.max(...swing.map(length)) * 0.9 + length([nod, yaw, roll]) * 0.35 + Math.abs(sunk) * 0.03;
    return {
      uAway: [away],
      uTurn: turn.flat(),
      uMoved: move,
      uLow: this.rig.low.map((v) => v - reach),
      uHigh: this.rig.high.map((v) => v + reach),
      uFloor: [this.soles, this.soles],
      uHead: halves([-nod, yaw, roll]),
      uNeck: [...this.neck, ...this.middle],
      uSink: [sunk, this.hips, wide, tall],
      uBelly: at(this.belly),
      uPoke: [...this.poke.place, FINGER],
      uPush: this.poke.way.map((v) => v * this.poke.at),
      uHard: hard.flatMap(({ at: place, wide: w }) => [...place, w]),
      uSlid: hard.flatMap(({ slid }) => slid),
      uTipped: hard.flatMap(({ tipped }) => tipped),
      uHards: poked ? hard.length : -1,
      uSwingA: swing.slice(0, 4).flat(),
      uSwingB: swing.slice(4).flat(),
      uRootA: root.slice(0, 4).flat(),
      uRootB: root.slice(4).flat(),
      uJointA: joint.slice(0, 4).flat(),
      uJointB: joint.slice(4).flat(),
      uBentA: bent.slice(0, 4),
      uBentB: bent.slice(4),
      uJoinA: join.slice(0, 4),
      uJoinB: join.slice(4),
      uLongA: long.slice(0, 4),
      uLongB: long.slice(4),
      uTrail: at(this.trail),
      uCare: [0.82 / (1 + bend + Math.abs(this.poke.at) * 0.03)],
      uKeep: [1 + wide * middle, 1 / (1 + sunk * slope)],
      uGlint: facing.slice(0, 2),
    };
  }
}
