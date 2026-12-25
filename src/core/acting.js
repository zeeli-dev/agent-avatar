// What the states and the moments look like, played by a whole body. A state runs for as long as it lasts, a
// moment for a second or so on top of it. Both only say what is wanted (motion.js `rest`); weight, lateness
// and settling come from the springs, so nothing here is ever a finished movement.
//
// `t` is the time since it began, in seconds; `me` says who plays: { motion, small, body, phase }.

const TAU = Math.PI * 2;
const wave = (t, long) => Math.sin((t / long) * TAU);
/** 0, then up to 1 between `from` and `full`, and down again between `until` and `gone`. */
const during = (t, from, full, until, gone) =>
  ease((t - from) / (full - from)) * (1 - ease((t - until) / (gone - until)));
const ease = (v) => {
  const t = Math.max(0, Math.min(1, v));
  return t * t * (3 - 2 * t);
};
/** Adds up, out and front to both limbs of a kind. */
const hold = (aim, kind, up, out = 0, front = 0) => {
  for (const side of aim[kind]) {
    side[0] += up;
    side[1] += out;
    side[2] += front;
  }
};
const lean = (turn, nod, yaw = 0, roll = 0) => {
  turn[0] += nod;
  turn[1] += yaw;
  turn[2] += roll;
};
/** Once, when the time passes `when`. */
const cue = (me, when) => me.now >= when && me.now - me.step < when;

const HOVER = 6;
const flies = (me) => me.resting === 'float';
const flap = (aim, t, hard) => hold(aim, 'wing', wave(t, 0.19) * 0.42 * hard, 0, wave(t + 0.04, 0.19) * 0.22 * hard);
const breathe = (aim, t, deep, long) => {
  const air = wave(t, long);
  aim.puff += deep * air;
  aim.head[0] -= deep * air * 0.9;
  hold(aim, 'arm', deep * air * 1.6, deep * air * 2);
};

// How each build works. `t` runs in beats.
const WORK = {
  // Bounces in the knees and types with both hands.
  hop: { beat: 0.5, play: (aim, b) => typing(aim, b, 1.9, 0.42) },
  // From one foot to the other.
  waddle: {
    beat: 0.74,
    play: (aim, b) => {
      const to = wave(b, 2);
      aim.x += to * 1.8;
      lean(aim.body, 0, -to * 0.1, to * 0.085);
      lean(aim.head, 0, 0, -to * 0.05);
      aim.foot[0][0] += Math.max(0, to) * 0.45;
      aim.foot[1][0] += Math.max(0, -to) * 0.45;
      typing(aim, b, 0.8, 0.3);
    },
  },
  heavy: {
    beat: 1.5,
    play: (aim, b) => {
      const to = wave(b, 2);
      aim.x += to * 1.6;
      aim.lift -= 1.4 * (0.5 + 0.5 * wave(b - 0.2, 1));
      lean(aim.body, 0.03, 0, to * 0.045);
      lean(aim.head, 0.05 * wave(b, 1), to * 0.08);
      typing(aim, b, 0, 0.22);
    },
  },
  rock: {
    beat: 0.95,
    play: (aim, b) => {
      const to = wave(b, 2);
      aim.x += to * 1.2;
      lean(aim.body, 0, to * 0.1, to * 0.075);
      lean(aim.head, 0.05 * wave(b + 0.2, 1), 0, -to * 0.03);
      typing(aim, b, 0.6, 0.3);
    },
  },
  // Every beat sends a wave through the jelly.
  wobble: {
    beat: 0.62,
    play: (aim, b) => {
      aim.x += Math.sign(wave(b, 2)) * 1.3;
      aim.lift -= wave(b, 1) > 0.3 ? 3 : 0;
      typing(aim, b, 0, 0.35);
    },
  },
  float: {
    beat: 1.5,
    play: (aim, b) => {
      aim.lift += HOVER * 0.5 + 2.2 * wave(b, 1);
      aim.x += 2.2 * wave(b, 2);
      lean(aim.body, 0.05, 0.1 * wave(b + 0.3, 2), 0.06 * wave(b - 0.3, 2));
      hold(aim, 'arm', 0.3 * wave(b, 1), 0.2, 0.2);
    },
  },
  flutter: {
    beat: 1.1,
    play: (aim, b, t) => {
      aim.lift += HOVER + 2 + 1.6 * wave(b, 1);
      aim.x += 2.4 * wave(b, 2.3);
      lean(aim.body, 0.09, 0.12 * wave(b, 3), 0.07 * wave(b - 0.4, 2.3));
      hold(aim, 'foot', -0.2, 0, -0.35);
      flap(aim, t, 1);
    },
  },
  // One thing after the other, each with a small stop.
  stiff: {
    beat: 0.42,
    play: (aim, b) => {
      const n = Math.floor(b);
      aim.lift -= n % 2 ? 1.6 : 0;
      lean(aim.head, 0.05, [-0.12, 0, 0.14, 0.05][Math.floor(n / 3) % 4], [0.05, -0.05, 0][n % 3]);
      const hands = n % 2 ? 0.55 : -0.1;
      aim.arm[0][0] += hands;
      aim.arm[1][0] += 0.45 - hands;
      hold(aim, 'arm', 0, 0, 0.3);
    },
  },
};
const typing = (aim, b, knees, hands) => {
  aim.lift -= knees * (0.5 - 0.5 * Math.cos(b * TAU));
  hold(aim, 'arm', 0.12, 0, 0.45);
  aim.arm[0][0] += hands * wave(b, 1);
  aim.arm[1][0] -= hands * wave(b, 1);
};

// Turns a second of a rotor, for those who have one.
const ROTOR = { idle: 0.3, working: 1.4, attention: 0.9, done: 1.6, sleeping: 0, error: 0.12 };

/** What everybody does in each state. */
const STATES = {
  idle(aim, t, me) {
    if (flies(me)) aim.lift += HOVER;
    if (me.small) return;
    breathe(aim, t + me.phase, 0.013, 3.6);
    if (flies(me)) aim.lift += 1.3 * wave(t + me.phase, 4.4);
    // The weight goes from one side to the other, slowly.
    const side = wave(t + me.phase * 3, 11) + 0.5 * wave(t, 7.3);
    aim.x += side * 0.8;
    // And it turns a little, there and back: near and far slide past each other, which is what shows it is round.
    const round = wave(t + me.phase * 2, 9.5);
    lean(aim.body, 0, round * 0.17, side * 0.014);
    lean(aim.head, 0.02 * wave(t + me.phase, 7.3), -round * 0.05, side * 0.012);
    aim.tail[0][1] = aim.tail[1][1] = 0.12 * wave(t + me.phase, 2.7);
  },
  working(aim, t, me) {
    const { beat, play } = WORK[me.motion];
    if (flies(me)) aim.lift += HOVER * 0.6;
    // Busy for a while, then a thought: it stops, tilts its head and looks up.
    const round = (t + me.phase) % 5.2;
    const thinks = during(round, 3.9, 4.15, 5, 5.2);
    if (thinks < 0.5) play(aim, t / beat, t);
    else if (me.motion === 'flutter') WORK.flutter.play(aim, t / beat, t);
    lean(aim.body, 0.05 * (1 - thinks));
    lean(aim.head, 0.13 - 0.3 * thinks, 0.12 * wave(t + me.phase, 3.1) * (1 - thinks), 0.15 * thinks);
    if (thinks) aim.arm[1][0] += 0.5 * thinks;
  },
  // Leans over to you, keeps looking, waves; waits; asks again from the other side.
  attention(aim, t, me) {
    const round = t % 3.4;
    const side = Math.floor(t / 3.4) % 2 ? -1 : 1;
    const asks = during(round, 0, 0.25, 1.5, 1.9);
    if (flies(me)) aim.lift += HOVER;
    if (me.motion === 'flutter') flap(aim, t, asks);
    aim.z += 3 + 4 * asks;
    lean(aim.body, 0.03 + 0.05 * asks, 0, side * 0.05 * asks);
    lean(aim.head, -0.1, 0, side * (0.05 + 0.13 * asks));
    hold(aim, 'ear', 0.3, 0, 0.15);
    const hand = aim.arm[side > 0 ? 0 : 1];
    hand[0] += 1.05 * asks;
    hand[1] += asks * (0.25 + 0.5 * wave(round, 0.34));
    // Then it waits, and tilts its head the other way: well?
    const waits = during(round, 2.1, 2.4, 2.9, 3.3);
    lean(aim.head, 0.05 * waits, side * 0.1 * waits, side * -0.16 * waits);
    lean(aim.body, 0.03 * waits);
    // Two bounces on the toes.
    aim.lift += asks * (me.waves ? 1.2 : 2.6) * Math.max(-1, wave(round, 0.42)) * (round < 1.3 ? 1 : 0) - 1.2 * asks;
  },
  // Jumps for joy twice, and is quietly pleased after that.
  done(aim, t, me) {
    if (flies(me)) aim.lift += HOVER;
    if (cue(me, 0.02)) me.body.jump(1.1);
    if (cue(me, 1)) me.body.jump(0.7);
    const joy = during(t, 0.1, 0.25, 1.35, 1.9);
    hold(aim, 'arm', 1 * joy, 0.35 * joy);
    hold(aim, 'ear', 0.25);
    if (me.motion === 'flutter') flap(aim, t, joy);
    lean(aim.head, -0.13 * joy - 0.03);
    if (t < 1.9) return;
    const again = (t - 1.9) % 6.5;
    if (again >= 4.5 && again - me.step < 4.5) me.body.jump(0.45);
    if (me.small) return;
    const sway = wave(t, 2.6) * during(again, 0, 0.6, 3.4, 4.2);
    aim.x += sway * 1.4;
    lean(aim.body, 0, 0, sway * 0.05);
    lean(aim.head, 0, 0, sway * 0.05);
    breathe(aim, t, 0.01, 2.6);
  },
  // All the stuffing sinks to the bottom, the head hangs to one side.
  sleeping(aim, t, me) {
    const side = me.phase > 4.5 ? -1 : 1;
    aim.lift -= 7.5;
    lean(aim.body, 0, 0, side * 0.045);
    lean(aim.head, 0.12, side * 0.08, side * 0.17);
    hold(aim, 'arm', -0.3, -0.1, 0.1);
    hold(aim, 'ear', -0.4, 0.25);
    hold(aim, 'wing', -0.45, 0, 0.3);
    if (me.small) return;
    const air = wave(t + me.phase, 4.6);
    aim.puff += 0.026 * air;
    aim.lift += 1.3 * air;
    lean(aim.head, -0.035 * air);
  },
  // Lets everything hang, sighs, shakes its head a little.
  error(aim, t, me) {
    aim.lift -= 5;
    if (flies(me)) aim.lift += HOVER + 1;
    const round = (t + 3.6) % 4.6;
    const no = during(round, 3.5, 3.7, 4.2, 4.6);
    const sigh = me.small ? 0 : during(round, 0.4, 1.3, 1.5, 2.3);
    lean(aim.body, 0.03);
    lean(aim.head, 0.14 - 0.1 * no, 0.3 * no * wave(round - 3.5, 0.55), -0.06);
    aim.puff += 0.03 * sigh;
    aim.lift += 2 * sigh;
    hold(aim, 'arm', -0.35, -0.15, 0.1);
    hold(aim, 'ear', -0.55, 0.3);
    hold(aim, 'wing', -0.4);
  },
};

// The small thing each build does unasked.
const TRICKS = {
  hop: 'hop',
  waddle: 'shake',
  heavy: 'stretch',
  rock: 'stretch',
  wobble: 'jiggle',
  float: 'swoop',
  flutter: 'swoop',
  stiff: 'scan',
};
const PLAYS = {
  hop(aim, t, me) {
    if (cue(me, 0.02)) me.body.jump(0.75);
    hold(aim, 'arm', 0.7 * during(t, 0.12, 0.25, 0.5, 0.8));
  },
  // Like a wet dog, from the head down.
  shake(aim, t) {
    const hard = during(t, 0.05, 0.2, 0.55, 1);
    lean(aim.head, 0.08 * hard, 0, 0.3 * hard * wave(t, 0.19));
    lean(aim.body, 0, 0.35 * hard * wave(t - 0.05, 0.19));
    hold(aim, 'arm', 0.1 * hard, 0.35 * hard);
  },
  stretch(aim, t) {
    const up = during(t, 0.1, 0.5, 0.75, 1.05);
    aim.tall += 4 * up;
    aim.lift -= 2.5 * during(t, 0, 0.12, 0.16, 0.4);
    aim.puff += 0.02 * up;
    lean(aim.head, -0.22 * up, 0, 0.08 * up);
    hold(aim, 'arm', 0.95 * up, 0.3 * up);
  },
  jiggle(aim, t) {
    aim.x += 3.4 * wave(t, 0.36) * during(t, 0, 0.1, 0.4, 0.75);
    aim.lift -= 3 * during(t, 0, 0.1, 0.12, 0.3);
  },
  swoop(aim, t, me) {
    if (cue(me, 0.02)) me.body.jump(0.6);
    aim.x += 6 * wave(t, 1.1) * during(t, 0, 0.2, 0.8, 1.1);
    lean(aim.body, 0, 0, 0.2 * wave(t + 0.12, 1.1) * during(t, 0, 0.2, 0.8, 1.1));
    flap(aim, t, during(t, 0, 0.1, 0.8, 1.1));
  },
  scan(aim, t) {
    lean(aim.head, 0, t < 0.35 ? -0.5 : t < 0.75 ? 0.5 : 0);
    hold(aim, 'ear', t < 0.75 ? 0.3 : 0);
  },
};

/** `long` is how many seconds a moment takes, `play` what the body does. The face is in face.js. */
export const MOMENTS = {
  blink: { long: 0.13 },
  blinks: { long: 0.4 },
  trick: { long: 1.05, play: (aim, t, me) => PLAYS[TRICKS[me.motion]](aim, t, me) },
  // The head goes back, and the belly shakes.
  laugh: {
    long: 1.1,
    play(aim, t) {
      const fun = during(t, 0, 0.12, 0.7, 1.05);
      lean(aim.head, -0.2 * fun, 0, 0.07 * fun * wave(t, 0.5));
      lean(aim.body, -0.05 * fun);
      aim.lift -= fun * (1.6 + 2.6 * wave(t, 0.21));
      hold(aim, 'arm', 0.3 * fun, 0.15 * fun, 0.2 * fun);
    },
  },
  wink: {
    long: 0.95,
    play(aim, t, me) {
      const nice = during(t, 0, 0.18, 0.55, 0.9);
      aim.z += 5 * nice;
      lean(aim.head, 0.04 * nice, -0.12 * nice, 0.24 * nice);
      lean(aim.body, 0, 0, 0.07 * nice);
      aim.ear[1][0] += 0.45 * nice;
      aim.arm[1][0] += 0.4 * nice;
      if (!me.small) aim.arm[1][1] += 0.35 * nice;
    },
  },
  // Startled: up and back at once, then a look to see what it was.
  wow: {
    long: 1.05,
    play(aim, t, me) {
      if (cue(me, 0.01)) me.body.jump(0.4);
      const back = during(t, 0, 0.1, 0.35, 0.75);
      aim.z -= 6 * back;
      lean(aim.body, -0.12 * back);
      lean(aim.head, -0.14 * back + 0.1 * during(t, 0.5, 0.75, 0.85, 1.05));
      hold(aim, 'arm', 0.75 * back, 0.6 * back);
      hold(aim, 'ear', 0.4 * back);
    },
  },
  wave: {
    long: 1.4,
    play(aim, t) {
      const hi = during(t, 0, 0.2, 1.05, 1.4);
      aim.arm[1][0] += 1.2 * hi;
      aim.arm[1][1] += hi * (0.3 + 0.6 * wave(t, 0.3));
      aim.arm[1][2] += 0.4 * hi;
      lean(aim.head, -0.05 * hi, 0, 0.14 * hi);
      lean(aim.body, 0, 0, -0.05 * hi);
      aim.lift -= hi * (0.8 + 0.8 * wave(t, 0.3));
    },
  },
  // Winds up, jumps, goes all the way round and a little too far.
  twirl: {
    long: 1.3,
    play(aim, t, me) {
      if (cue(me, 0.06)) me.body.jump(0.85);
      const wound = 0.45 * ease(t / 0.2);
      const past = 0.22 * ease((t - 0.82) / 0.12) * (1 - ease((t - 0.94) / 0.3));
      aim.spin = t < 0.2 ? -wound : -0.45 + (TAU + 0.45) * ease((t - 0.2) / 0.68) + past;
      hold(aim, 'arm', 0.3 * during(t, 0.2, 0.3, 0.7, 1), 0.2);
    },
  },
  // Somebody new is set down on the table.
  pop: {
    long: 0.75,
    play(aim, t, me) {
      if (cue(me, 0.01)) me.body.drop(15);
      hold(aim, 'arm', 0.6 * (1 - ease(t / 0.4)), 0.4 * (1 - ease(t / 0.4)));
    },
  },
};

/** The six states and what is wanted of the body in each. */
export const act = (state, aim, t, me) => {
  aim.rotor = me.small ? 0 : ROTOR[state];
  STATES[state](aim, t, me);
};
export { ease };
