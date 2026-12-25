// A toy that weighs something. `Body` holds one avatar's springs: where it stands, how it leans, how far it
// sank into itself, how its head and every limb hang. acting.js says what it wants (an aim); the springs get
// it there, late and a little too far, the way stuffing does. `pose` turns that into the shader's numbers.
//
// Units: 120 to the box, y down, seconds, radians. A turn is [nod, yaw, roll]: down, to the right, clockwise.
//
// Time passes in even TICKs, however rarely somebody is drawn: at 60, 20 or 5 pictures a second the same movement
// ends at the same place at the same time. A tick runs hundreds of times a second on a page full of avatars, so
// what it needs is written into the lists below instead of making new ones.
import { placed } from './face.js';
import { add, cross, length, rigFor, unit } from './rig.js';
import { TILT } from './shaders.js';

const TAU = Math.PI * 2;
/** The time between two looks at what is wanted. Something fast takes two steps in it. */
export const TICK = 1 / 60;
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
const pull = (s, to, often, stops, dt) => {
  const w = often * TAU;
  s.speed += (w * w * (to - s.at) - 2 * stops * w * s.speed) * dt;
  s.at += s.speed * dt;
};
// Two blades look the same after half a turn, and a small angle is all the shader takes.
const around = (angle) => angle - Math.PI * Math.round(angle / Math.PI);
const busy = (s, to, enough) => Math.abs(s.at - to) > enough || Math.abs(s.speed) > enough * 6;
const set = (s, at, speed = 0) => {
  s.at = at;
  s.speed = speed;
};
const copy = (list, from) => {
  for (let i = 0; i < list.length; i++) set(list[i], from[i].at, from[i].speed);
};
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

/** A turn the way the shader wants it: as long as the tangent of half its angle. Written into `to` from `i` on. */
const halves = (x, y, z, to, i = 0) => {
  const a = Math.sqrt(x * x + y * y + z * z);
  const k = a < 1e-5 ? 1 : Math.tan(a / 2) / a;
  to[i] = x * k;
  to[i + 1] = y * k;
  to[i + 2] = z * k;
};

/** Turn left or right, then nod, then roll: three columns, one after the other. */
const turned = (nod, yaw, roll, to = new Array(9)) => {
  const [cy, sy, cn, sn] = [Math.cos(yaw), Math.sin(yaw), Math.cos(nod), Math.sin(nod)];
  const [cr, sr] = [Math.cos(roll), Math.sin(roll)];
  const put = (i, x, y, z) => {
    to[i] = cr * x - sr * y;
    to[i + 1] = sr * x + cr * y;
    to[i + 2] = z;
  };
  put(0, cy, -sn * sy, -cn * sy);
  put(3, 0, cn, -sn);
  put(6, sy, sn * cy, cn * cy);
  return to;
};
const out = (m, x, y, z, to = [0, 0, 0]) => {
  to[0] = m[0] * x + m[3] * y + m[6] * z;
  to[1] = m[1] * x + m[4] * y + m[7] * z;
  to[2] = m[2] * x + m[5] * y + m[8] * z;
  return to;
};
const into = (m, x, y, z, to = [0, 0, 0]) => {
  to[0] = m[0] * x + m[1] * y + m[2] * z;
  to[1] = m[3] * x + m[4] * y + m[5] * z;
  to[2] = m[6] * x + m[7] * y + m[8] * z;
  return to;
};
// Written over by every tick and every picture.
const ROOM = { turn: new Array(9).fill(0), move: [0, 0, 0] };
const STEPPED = new Array(9).fill(0);
const DOWN = [0, 0, 0];
const PUSHED = [0, 0, 0];
const HERE = [0, 0, 0];
const HELD = [0, 0, 0];
const LEANS = [0, 0, 0];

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
const HOLDS = ['arm', 'ear', 'wing', 'tail', 'foot'];
/** The same list as `rest`, wiped to be used again. */
export const wipe = (aim) => {
  aim.x = aim.z = aim.lift = aim.puff = aim.tall = aim.spin = aim.rotor = 0;
  aim.body.fill(0);
  aim.head.fill(0);
  for (const kind of HOLDS) {
    aim[kind][0].fill(0);
    aim[kind][1].fill(0);
  }
  return aim;
};

const SPRINGS = ['x', 'z', 'lift', 'puff', 'tall'];
const TURNS = ['body', 'head', 'trail'];
const NOBODY = new Float32Array(0);
const SEATS = 8;
const EDGE = 36; // from the middle of somebody to its skin, about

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
    this.high = this.soles - this.rig.low[1];
    for (const name of SPRINGS) this[name] = spring();
    for (const name of TURNS) this[name] = [spring(), spring(), spring()];
    this.belly = [spring(), spring()];
    this.poke = { ...spring(), to: 0, place: NONE, goal: NONE, way: [0, 0, 1] };
    this.hard = this.rig.hard.map(([at, wide]) => ({ at, wide }));
    this.limbs = this.rig.limbs.map((limb) => ({
      ...limb,
      share: smooth(this.neck[0], this.neck[1], limb.root[1]),
      tip: add(limb.root, limb.way, limb.long),
      swing: [spring(), spring(), spring()],
      hz: this.build.limb[0] * SWING[limb.kind] * Math.max(0.6, Math.min(1.5, Math.sqrt(13 / limb.long))),
      felt: false, // whether it knows where its joint was
      here: [0, 0, 0],
      speed: [0, 0, 0],
    }));
    // How far to the side its arms or wings can get.
    const arms = this.limbs.filter(({ kind }) => kind === 'arm' || kind === 'wing');
    this.span = Math.max(0, ...arms.map(({ root, far }) => Math.abs(root[0] - 60) + far));
    this.waves = this.limbs.some(({ kind }) => kind === 'arm');
    this.legs = { phase: '', left: 0, high: 0, force: 0, speed: 0 };
    this.spin = 0;
    this.spinning = 0;
    this.aloft = false;
    this.roof = -12; // the top of the picture: nobody jumps out of it
    this.rough = 1; // the smaller the picture, the sooner nobody sees that it still moves
    this.aim = rest();
    this.left = 0;
    this.numbers = this.#numbers();
  }

  /** Crouches, pushes off and flies: `high` units, as far as this build can. */
  jump(share = 1) {
    if (this.lift.at > 1 && this.aim.lift <= 0) return;
    const room = this.rig.low[1] - this.roof - Math.max(0, this.aim.lift);
    const { legs } = this;
    legs.phase = 'crouch';
    legs.left = 0.13;
    legs.high = Math.max(3, Math.min(this.build.jump * share, room));
  }

  /** Let go of in the air, this high. */
  drop(high) {
    set(this.lift, high);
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
    pull(lift, aim.lift - 4 - legs.high * 0.22, 4.2, 0.85, dt);
    legs.left -= dt;
    if (legs.left > 0) return;
    legs.speed = Math.sqrt(2 * GRAVITY * legs.high);
    legs.phase = 'push';
    legs.force = (legs.speed * legs.speed) / (2 * Math.max(3, aim.lift - lift.at));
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
    else if (this.aloft) pull(lift, aim.lift, 1.1, 0.5, dt);
    else pull(lift, aim.lift, this.build.leg[0], this.build.leg[1], dt);
  }
  get #hover() {
    return this.aloft || this.legs.phase === 'air' ? Math.max(0, this.lift.at) : 0;
  }

  /** The room: three columns that turn, and what to add. Also how far it sank and how wide that makes it. */
  #room() {
    const { body, build, middle, soles, spin } = this;
    const [nod, yaw, roll] = [body[0].at, body[1].at, body[2].at];
    const { turn, move } = ROOM;
    turned(nod, yaw + spin, roll, turn);
    const hover = this.#hover;
    const [x, z] = middle;
    // It tips over the edge it leans on, and turns around its middle once it is in the air.
    const stands = 1 - Math.min(1, hover / 8);
    const side = clamp(roll / 0.05, 1) * build.base * stands;
    const front = clamp(nod / 0.05, 1) * build.base * stands * 0.8;
    const foot = soles - 40 * (1 - stands);
    const [c, s] = [Math.cos(yaw + spin), Math.sin(yaw + spin)];
    out(turn, x + c * side - s * front, foot, z + s * side + c * front, move);
    // Somebody whose face is not in the middle takes a step to the side as it goes round.
    const aside = (60 - x) * (1 - Math.cos(spin));
    move[0] = x + side + this.x.at + aside - move[0];
    move[1] = foot - hover - move[1];
    move[2] = z + front + this.z.at - move[2];
    ROOM.sunk = this.#sunk;
    ROOM.wide = ROOM.sunk * 0.006 + this.puff.at;
    return ROOM;
  }
  /** How far down into itself it is, less than nothing when it is stretched. Never more than stuffing gives. */
  get #sunk() {
    const { at, speed } = this.lift;
    const most = SQUASH * this.high * Math.min(1, this.build.soft * 3);
    const raw =
      (this.#hover ? -Math.min(1.5, Math.abs(speed) * 0.012) * Math.min(1, at / 4) : -at * 0.7) - this.tall.at;
    return most * Math.tanh(raw / most);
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
  /** Where a point of the toy is before the room turns it: dented, sunk, and bent at the neck by its `share`. */
  #bent(p, share, { sunk, wide }, to) {
    const { middle, soles, head, belly } = this;
    const [x, y, z] = Math.abs(this.poke.at) > 0.05 ? add(p, this.#dent(p), -1) : p;
    const [mx, mz] = middle;
    const high = soles - y;
    const bulge = 1 / (1 + 11 * (high / this.high - 0.34) ** 2);
    const wider = 1 + wide * bulge;
    // From the neck, which it turns around.
    const px = (x - mx) * wider + belly[0].at * bulge;
    const py = y + sunk * smooth(3, this.hips, high) - this.neck[0];
    const pz = (z - mz) * wider + belly[1].at * bulge;
    const [ax, ay, az] = [-head[0].at * share, head[1].at * share, head[2].at * share];
    const a = Math.sqrt(ax * ax + ay * ay + az * az);
    let [c, s, t] = [1, 1, 0];
    if (a > 1e-5) {
      c = Math.cos(a);
      s = Math.sin(a) / a;
      t = ((1 - c) * (ax * px + ay * py + az * pz)) / (a * a);
    }
    to[0] = mx + px * c + (ay * pz - az * py) * s + ax * t;
    to[1] = this.neck[0] + py * c + (az * px - ax * pz) * s + ay * t;
    to[2] = mz + pz * c + (ax * py - ay * px) * s + az * t;
    return to;
  }

  /** How the body is held. Down on its feet it leans over them, and straightens as it pushes off. */
  get #leans() {
    const { body } = this.aim;
    LEANS[0] = body[0] + Math.max(0, Math.min(9, -this.lift.at)) * 0.018;
    LEANS[1] = body[1];
    LEANS[2] = body[2];
    return LEANS;
  }

  #step(dt) {
    const { build, aim, x, z, lift, body, head, belly } = this;
    const [wasX, wasUp, wasZ] = [x.speed, lift.speed, z.speed];
    const [often, stops] = build.turn;
    pull(x, aim.x, often, stops, dt);
    pull(z, aim.z, often, stops, dt);
    pull(this.puff, aim.puff, 3, 0.6, dt);
    pull(this.tall, aim.tall, 2.2, 0.45, dt);
    const leans = this.#leans;
    const hurried = often * (this.poke.at > 1 ? 1.6 : 1);
    for (let i = 0; i < 3; i++) pull(body[i], leans[i], hurried, stops, dt);
    this.#legs(dt);
    const ax = clamp((x.speed - wasX) / dt, 1500);
    const up = clamp((lift.speed - wasUp) / dt, 1500);
    const az = clamp((z.speed - wasZ) / dt, 1500);
    // The head stays behind when the feet go, and drops forward when they stop.
    head[0].speed += (up * 0.009 - az * 0.035) * dt;
    head[2].speed -= ax * 0.035 * dt;
    for (let i = 0; i < 3; i++) pull(head[i], aim.head[i], build.head[0], build.head[1], dt);
    for (let i = 0; i < 2; i++) {
      belly[i].speed -= (i ? az : ax) * 0.5 * build.soft * dt;
      pull(belly[i], 0, build.belly[0], build.belly[1], dt);
      belly[i].at = clamp(belly[i].at, 3);
    }
    this.#finger(dt);
    this.#hang(dt);
  }

  #finger(dt) {
    const { poke } = this;
    if (!poke.to && !poke.at && !poke.speed) return;
    if (poke.to) pull(poke, poke.to, 6.5, 0.6, dt);
    else pull(poke, 0, 3, 0.2, dt);
    poke.place = add(poke.place, add(poke.goal, poke.place, -1), 1 - Math.exp(-16 * dt));
  }

  /** Every limb is a pendulum: it feels the place where it is sewn on being pulled away. */
  #hang(dt) {
    const { x, z, lift, body, head, trail } = this;
    const room = this.#room();
    into(room.turn, 0, GRAVITY, 0, DOWN);
    for (const limb of this.limbs) {
      const torque = this.#torque(limb, room, dt);
      if (limb.kind === 'rotor') limb.swing[1].at = around(limb.swing[1].at + this.aim.rotor * TAU * dt);
      else this.#swing(limb, torque, dt);
    }
    const wind = into(room.turn, x.speed, -lift.speed, z.speed, PUSHED);
    wind[0] += (body[1].speed + head[1].speed + this.spinning) * 34;
    for (let i = 0; i < 3; i++) pull(trail[i], clamp(wind[i] * -0.022, 2.6), 4, 0.4, dt);
  }
  /** How hard a limb is turned by its weight, and by where its joint is going. */
  #torque(limb, room, dt) {
    const { here, speed, way } = limb;
    const p = this.#bent(limb.tip, limb.share, room, HERE);
    out(room.turn, p[0], p[1], p[2], p);
    for (let i = 0; i < 3; i++) {
      const now = p[i] + room.move[i];
      const goes = limb.felt ? (now - here[i]) / dt : 0;
      PUSHED[i] = limb.felt ? clamp((speed[i] - goes) / dt, 1600) : 0;
      here[i] = now;
      speed[i] = goes;
    }
    limb.felt = true;
    const f = into(room.turn, PUSHED[0], PUSHED[1], PUSHED[2], PUSHED);
    f[0] += DOWN[0] * 0.8;
    f[1] += (DOWN[1] - GRAVITY) * 0.8;
    f[2] += DOWN[2] * 0.8;
    const k = 0.62 / limb.long;
    const [tx, ty, tz] = [way[1] * f[2] - way[2] * f[1], way[2] * f[0] - way[0] * f[2], way[0] * f[1] - way[1] * f[0]];
    f[0] = tx * k;
    f[1] = ty * k;
    f[2] = tz * k;
    return f;
  }
  #swing(limb, torque, dt) {
    const to = this.#held(limb);
    for (let i = 0; i < 3; i++) {
      const s = limb.swing[i];
      s.speed += torque[i] * dt;
      pull(s, to[i], limb.hz, this.build.limb[1], dt);
      if (Math.abs(s.at) > MOST) set(s, clamp(s.at, MOST), s.speed * 0.5);
    }
  }
  #held({ kind, side, way }) {
    const pair = this.aim[kind];
    if (!pair?.length) return HELD.fill(0);
    const [up, to, front] = pair[side > 0 ? 1 : 0];
    const limp = kind === 'ear' ? this.build.limp : 1;
    // An arm that is up already has nowhere to go but into the head.
    const more = kind === 'arm' && up > 0 ? Math.max(0.15, Math.min(1.3, 0.8 + way[1])) : 1;
    const [x, y, z] = [to * (side || 1) * limp, -up * more * limp, front * limp];
    HELD[0] = way[1] * z - way[2] * y;
    HELD[1] = way[2] * x - way[0] * z;
    HELD[2] = way[0] * y - way[1] * x;
    return HELD;
  }

  /** Lets `seconds` pass, all of them. Returns whether anything still moves. */
  move(seconds, aim) {
    // All the way round is where it began.
    if (this.spin - aim.spin > 4) this.spin -= TAU;
    const from = this.spin;
    const turns = aim.spin - from;
    this.spinning = seconds ? turns / seconds : 0;
    this.aim = aim;
    this.left += seconds;
    const ticks = Math.floor(this.left / TICK + 1e-6);
    this.left -= ticks * TICK;
    for (let i = 0; i < ticks; i++) {
      const steps = this.busy ? 2 : 1;
      for (let n = 1; n <= steps; n++) {
        this.spin = from + (turns * (i + n / steps)) / ticks;
        this.#step(TICK / steps);
      }
    }
    return this.#moves();
  }
  /** Whether it jumps, falls or gives way to a finger. */
  get airborne() {
    return !!this.legs.phase || Math.abs(this.poke.at) > 0.1;
  }
  /** Whether something fast is going on: a jump, a finger, a head that turns. */
  get busy() {
    const { body, head } = this;
    for (let i = 0; i < 3; i++) if (Math.abs(body[i].speed) > 0.35 || Math.abs(head[i].speed) > 0.35) return true;
    return this.airborne || Math.abs(this.lift.speed) > 8;
  }
  /** How fast it moves, in units a second: what decides how many pictures that is worth. */
  get flow() {
    const { x, z, lift, puff, tall, body, head } = this;
    let turns = Math.abs(this.spinning);
    for (let i = 0; i < 3; i++) turns += Math.abs(body[i].speed) + Math.abs(head[i].speed);
    let most = 0;
    for (const { swing, far, kind } of this.limbs) {
      const fast = kind === 'rotor' ? this.aim.rotor * TAU : Math.abs(swing[0].speed) + Math.abs(swing[2].speed);
      most = Math.max(most, fast * far);
    }
    const goes = Math.abs(x.speed) + Math.abs(z.speed) * 0.3 + Math.abs(lift.speed) + Math.abs(tall.speed);
    return goes + (turns + Math.abs(puff.speed)) * EDGE + most;
  }
  /** Whether anything is on its way: the whole of it, its soft parts, or what hangs from it. */
  #moves() {
    const { aim, rough } = this;
    if (this.legs.phase || aim.rotor || this.#yields(0.03 * rough) || this.#turns(0.0015 * rough)) return true;
    const far = 0.03 * rough;
    if (busy(this.lift, aim.lift, far) || busy(this.x, aim.x, far) || busy(this.z, aim.z, far)) return true;
    return this.limbs.some(({ swing }) => swing.some((s) => Math.abs(s.speed) > 0.025 * rough));
  }
  /** Whether what is soft still swings, gives way to a finger or comes back from it. */
  #yields(far) {
    const { poke } = this;
    const swings = (s) => busy(s, 0, far);
    if (this.trail.some(swings) || this.belly.some(swings) || busy(poke, poke.to, 0.04)) return true;
    return !!poke.at && length(add(poke.goal, poke.place, -1)) > 0.1;
  }
  #turns(least) {
    const [leans, { body, head, aim }] = [this.#leans, this];
    return body.some((s, i) => busy(s, leans[i], least)) || head.some((s, i) => busy(s, aim.head[i], least));
  }

  /** Takes over how another one of the same character stands and moves. */
  become(other) {
    for (const name of SPRINGS) set(this[name], other[name].at, other[name].speed);
    for (const name of TURNS) copy(this[name], other[name]);
    copy(this.belly, other.belly);
    Object.assign(this.poke, other.poke);
    Object.assign(this.legs, other.legs);
    for (const name of ['spin', 'spinning', 'aloft', 'left']) this[name] = other[name];
    this.aim.lift = other.aim.lift;
    for (const [i, { swing, felt, here, speed }] of other.limbs.entries()) {
      const limb = this.limbs[i];
      copy(limb.swing, swing);
      limb.felt = felt;
      for (let n = 0; n < 3; n++) [limb.here[n], limb.speed[n]] = [here[n], speed[n]];
    }
  }

  /** Is there at once, without a movement: for a picture that stands still, or after a long time unseen. */
  settle(aim) {
    this.aim = aim;
    this.spin = aim.spin;
    this.spinning = 0;
    this.left = 0;
    for (const name of SPRINGS) set(this[name], aim[name]);
    for (let i = 0; i < 3; i++) {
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
      const held = this.#held(limb);
      for (let i = 0; i < 3; i++) set(limb.swing[i], held[i]);
      limb.felt = false;
    }
  }
  /** Lets go of whatever it was doing, and stays where it is. A jump nobody saw is over. */
  relax() {
    for (const name of SPRINGS) this[name].speed = 0;
    for (const name of TURNS) for (const s of this[name]) s.speed = 0;
    for (const { swing } of this.limbs) for (const s of swing) s.speed = 0;
    for (const limb of this.limbs) limb.felt = false;
    if (this.legs.phase !== 'air') this.legs.phase = '';
    this.left = 0;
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
    const eye = into(room.turn, ...add(add(tilt([0, 0, away]), [60, 60, 0]), room.move, -1));
    const ray = into(room.turn, ...unit(tilt([x, y, -away])));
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
    for (let i = 0; i < 3; i++) {
      const turn = aim.head[i];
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
    const push = into(turned(0, -this.body[1].at, 0, STEPPED), ...way).map((v) => -v * d);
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
  /** Where a point of the toy as it stands was sewn: the way back from #bent. */
  #sewn(p) {
    const pivot = [this.middle[0], this.neck[0], this.middle[1]];
    const share = smooth(this.neck[0], this.neck[1], p[1]);
    const [nod, yaw, roll] = this.head.map((s) => s.at);
    const q = add(turnBy([nod * share, -yaw * share, -roll * share], add(p, pivot, -1)), pivot);
    return [q[0], q[1] - this.#sunk * smooth(3, this.hips, this.soles - q[1]), q[2]];
  }

  /** Room for the numbers the shader reads, with those that never change filled in. */
  #numbers() {
    const { limbs, soles, neck, middle } = this;
    const list = (size, from = []) => {
      const all = new Float32Array(size);
      all.set(from);
      return all;
    };
    const seats = Array.from({ length: SEATS }, (_, slot) => limbs.find((limb) => limb.slot === slot));
    const root = seats.flatMap((limb) => limb?.root ?? NONE);
    const bent = seats.map((limb) => limb?.share ?? 0);
    const join = seats.map((limb) => limb?.soft ?? 1);
    const long = seats.map((limb) => (limb?.far ?? 0) + 6);
    return {
      uAway: list(1),
      uTurn: list(9),
      uMoved: list(3),
      uLow: list(3),
      uHigh: list(3),
      uFloor: list(2, [soles, soles]),
      uHead: list(3),
      uNeck: list(4, [...neck, ...middle]),
      uSink: list(4),
      uBelly: list(2),
      uPoke: list(4, [0, 0, 0, FINGER]),
      uPush: list(3),
      uHard: NOBODY,
      uSlid: NOBODY,
      uTipped: NOBODY,
      uHards: -1,
      uSwingA: list(12),
      uSwingB: list(12),
      uRootA: list(12, root.slice(0, 12)),
      uRootB: list(12, root.slice(12)),
      uJointA: list(12),
      uJointB: list(12),
      uBentA: list(4, bent.slice(0, 4)),
      uBentB: list(4, bent.slice(4)),
      uJoinA: list(4, join.slice(0, 4)),
      uJoinB: list(4, join.slice(4)),
      uLongA: list(4, long.slice(0, 4)),
      uLongB: list(4, long.slice(4)),
      uTrail: list(3),
      uCare: list(1),
      uKeep: list(2),
      uGlint: list(2),
    };
  }
  /** The hard things near the finger, and how each is moved. */
  #hards(to) {
    const { poke, hard } = this;
    const near = ({ at: place, wide }) => length(add(place, poke.place, -1)) < FINGER * 1.8 + wide * 1.7;
    const all = Math.abs(poke.at) > 0.05 ? hard.filter(near) : [];
    to.uHards = Math.abs(poke.at) > 0.05 ? all.length : -1;
    if (!all.length) {
      to.uHard = to.uSlid = to.uTipped = NOBODY;
      return;
    }
    const carried = all.map((one) => this.#carried(one.at));
    to.uHard = Float32Array.from(all.flatMap(({ at: place, wide }) => [...place, wide]));
    to.uSlid = Float32Array.from(carried.flatMap(({ slid }) => slid));
    to.uTipped = Float32Array.from(carried.flatMap(({ tipped }) => tipped));
  }
  /** How its limbs hang, into the numbers. Returns how far the most bent one is turned. */
  #limbs(to, room) {
    let most = 0;
    for (const { slot, swing, root, share } of this.limbs) {
      const [list, joints, i] =
        slot < 4 ? [to.uSwingA, to.uJointA, slot * 3] : [to.uSwingB, to.uJointB, (slot - 4) * 3];
      halves(swing[0].at, swing[1].at, swing[2].at, list, i);
      most = Math.max(most, Math.hypot(list[i], list[i + 1], list[i + 2]));
      joints.set(this.#bent(root, share, room, HERE), i);
    }
    return most;
  }

  /** The numbers the shader reads. They belong to this body, and its next picture writes over them. */
  pose(away) {
    const { numbers: to, rig, soles, high: tall, hips, poke } = this;
    const room = this.#room();
    const { turn, sunk, wide } = room;
    const [nod, yaw, roll] = [this.head[0].at, this.head[1].at, this.head[2].at];
    to.uAway[0] = away;
    to.uTurn.set(turn);
    to.uMoved.set(room.move);
    const reach = 13 + Math.abs(nod) * 30 + Math.abs(roll) * 30;
    for (let i = 0; i < 3; i++) {
      to.uLow[i] = rig.low[i] - reach;
      to.uHigh[i] = rig.high[i] + reach;
      to.uPoke[i] = poke.place[i];
      to.uPush[i] = poke.way[i] * poke.at;
      to.uTrail[i] = this.trail[i].at;
    }
    halves(-nod, yaw, roll, to.uHead);
    to.uSink[0] = sunk;
    to.uSink[1] = hips;
    to.uSink[2] = wide;
    to.uSink[3] = tall;
    to.uBelly[0] = this.belly[0].at;
    to.uBelly[1] = this.belly[1].at;
    this.#hards(to);
    const swings = this.#limbs(to, room);
    const bend = swings * 0.9 + Math.hypot(nod, yaw, roll) * 0.35 + Math.abs(sunk) * 0.03;
    to.uCare[0] = 0.82 / (1 + bend + Math.abs(poke.at) * 0.03);
    const high = soles - this.face[1];
    const t = Math.max(0, Math.min(1, (high - 3) / (hips - 3)));
    const slope = (6 * t * (1 - t)) / (hips - 3);
    const middle = 1 / (1 + 11 * (high / tall - 0.34) ** 2);
    to.uKeep[0] = 1 + wide * middle;
    to.uKeep[1] = 1 / (1 + sunk * slope);
    const facing = out(turn, ...turnBy([-nod, yaw, roll], [0, 0, 1]));
    to.uGlint[0] = facing[0];
    to.uGlint[1] = facing[1];
    return to;
  }
}
