// How much this machine can give to avatars right now. The page comes first: whatever they take is measured, what
// the graphics chip and the page's own thread spend on them and how the page's frames do, and under pressure
// there are fewer and simpler pictures. Never slower ones: time always passes in full (life.js).
//
// No page in here, so that a test can play one.

/**
 * From everything there is down to hardly anything. `breath` is how much of their pictures those get who only
 * breathe, `rate` the same for everybody else, `level` how fine a picture is (stage.js: 0 is the best), `still`
 * how wide somebody idle has to be to breathe at all.
 */
export const STEPS = [
  { breath: 1, level: 0, rate: 1, still: 0 },
  { breath: 0.5, level: 0, rate: 1, still: 0 },
  { breath: 0.5, level: 1, rate: 1, still: 0 },
  { breath: 0.5, level: 2, rate: 1, still: 0 },
  { breath: 0.4, level: 2, rate: 0.5, still: 0 },
  { breath: 0.4, level: 2, rate: 0.5, still: 100 },
  { breath: 0.4, level: 2, rate: 0.34, still: Infinity },
];
const LAST = STEPS.length - 1;

const WINDOW = 400; // look at so many milliseconds before deciding anything
const CHIP = { most: 0.3, few: 0.1 }; // the share of the graphics chip's time that is too much, and that is little
const MAIN = { most: 0.2, few: 0.1 }; // the same for the page's own thread
const LATE = { most: 0.25, few: 0.08 }; // and the share of frames that come late
const OURS = 0.04; // somebody who takes less than this of both is not why frames are late
const PATIENCE = { least: 2500, most: 80_000 }; // how long it must go well before there is more
const EACH = 1e5; // handing a picture over costs as much as this many pixels, however small it is
const SHARE = 0.22; // how much of a frame the chip may work for avatars
const TURN = 2; // milliseconds of the page's thread a frame may take, and for somebody nobody has seen yet
const FIRST = 6;

const blend = (old, now) => (old === undefined ? now : old + (now - old) * 0.25);
/**
 * What a chip can do shows in the quickest of its last few pictures. The slow ones say that somebody else was at it
 * too, or that it had so little to do that it took its time: whoever gives it less because of that makes it slower.
 */
const FEW = 4;
const OWED = 16; // turns the chip may still owe an answer for
const SURE = 3; // answers before anybody believes them: the first pictures wake the chip up
const ONCE = 25; // milliseconds a turn counts for at most: longer ones were held up by something else

/** Where to start: a phone starts modestly and earns more, a computer the other way round. */
export const startFor = ({ coarse, cores = 8, memory = 8 }) => {
  if (coarse) return cores <= 4 || memory <= 4 ? 3 : 1;
  return cores <= 2 || memory <= 2 ? 2 : 0;
};

export class Pace {
  constructor(step = 0) {
    this.step = step;
    this.usual = 1000 / 60; // how long a frame of this screen takes
    this.patience = PATIENCE.least * (step ? 1.5 : 1);
    this.good = 0; // how long it has gone well
    this.raised = -Infinity; // when there was more, last
    this.now = 0;
    this.pixels = step ? 6e5 : 2.5e6; // for a frame, as long as nobody knows what a pixel costs
    this.told = 0; // how often the chip said what it took
    this.price = []; // milliseconds of the chip for a million pixels, at each level
    this.last = []; // what its last pictures say about that
    this.each = undefined; // milliseconds of the page's thread for a picture
    this.owed = []; // what the chip has not answered for yet: { pixels, pictures, level }
    this.sent = false; // whether anything was drawn in the frame before
    this.#clear();
  }
  #clear() {
    this.seen = { time: 0, frames: 0, late: 0, chip: 0, main: 0, pictures: 0 };
  }
  get plan() {
    return STEPS[this.step];
  }

  /**
   * One turn of the loop. `took` is the time since the frame before, 0 when there was a pause; `passed` the time
   * since the turn before in any case; `chip` what the graphics chip needed for the oldest `pictures` it still
   * owes an answer for, undefined when it has none.
   */
  frame({ took, passed, chip, pictures = 0 }) {
    this.now += passed;
    this.seen.time += Math.min(passed, WINDOW);
    if (took) this.#took(took);
    if (chip !== undefined) this.#answer(chip, pictures);
    if (this.seen.time >= WINDOW) this.#judge();
  }
  /** The chip says how long it took. It may say so a few frames later. */
  #answer(chip, pictures) {
    let [pixels, level] = [0, 0];
    for (let left = pictures; left > 0 && this.owed.length; ) {
      const turn = this.owed.shift();
      left -= turn.pictures;
      pixels += turn.pixels;
      level = turn.level;
    }
    if (!pixels) return;
    this.last[level] = [(chip / pixels) * 1e6, ...(this.last[level] ?? [])].slice(0, FEW);
    this.price[level] = Math.min(...this.last[level]);
    this.told++;
    if (this.told > SURE) this.seen.chip += (this.price[level] * pixels) / 1e6;
  }
  /** A frame came this long after the one before it. */
  #took(took) {
    // A screen that slows down to save power is not late; it only takes a while to believe it.
    this.usual = Math.max(4, Math.min(34, took, this.usual * 1.003));
    this.seen.frames++;
    const late = took > this.usual * 1.7;
    if (late) this.seen.late++;
    if (this.sent) this.pixels = Math.max(1.5e5, Math.min(6e6, this.pixels * (late ? 0.8 : 1.05)));
    this.sent = false;
  }
  /** What a turn cost the page's thread, and how much it asked of the chip. */
  drew({ main, pictures, pixels }) {
    this.seen.main += Math.min(main, ONCE);
    if (!pictures) return;
    this.seen.pictures += pictures;
    this.each = blend(this.each, main / pictures);
    this.sent = true;
    this.owed.push({ pixels, pictures, level: this.plan.level });
    if (this.owed.length > OWED) this.owed.shift();
  }

  /** What share of the time they took, and of the frames that came late, each with what it may be. */
  #shares() {
    const { time, frames, late, chip, main } = this.seen;
    const ours = !this.told || chip / time > OURS || main / time > OURS;
    return [
      [chip / time, CHIP],
      [main / time, MAIN],
      [frames > 5 && ours ? late / frames : 0, LATE],
    ];
  }
  #judge() {
    const { time, pictures } = this.seen;
    const shares = this.#shares();
    this.#clear();
    // Who draws nothing learns nothing: while a page opens many a frame is late.
    if (!pictures) return;
    if (shares.some(([share, { most }]) => share > most)) {
      this.#lower(shares.some(([share, { most }]) => share > most * 2) ? 2 : 1);
      return;
    }
    this.good = shares.every(([share, { few }]) => share <= few) ? this.good + time : 0;
    if (this.good >= this.patience && this.step) this.#raise();
  }
  #lower(by) {
    // What was given a moment ago was too much: next time it takes longer to believe it.
    if (this.now - this.raised < 12_000) this.patience = Math.min(PATIENCE.most, this.patience * 2);
    this.raised = -Infinity;
    this.good = 0;
    this.step = Math.min(LAST, this.step + by);
  }
  #raise() {
    // It held for a long time, so there is no grudge.
    if (this.now - this.raised > 60_000) this.patience = Math.max(PATIENCE.least, this.patience / 2);
    this.raised = this.now;
    this.good = 0;
    this.step--;
  }

  /** What a picture so many device pixels wide is reckoned at. */
  static size = (wide) => wide * wide + EACH;
  /** What this frame may ask for: pixels of the chip, and pictures of the page's thread. */
  room(first) {
    const { price, plan, usual, each } = this;
    const known = price[plan.level] ?? Math.max(0, ...price.filter(Boolean));
    const pixels = known ? ((usual * SHARE) / known) * 1e6 : this.pixels;
    return { pixels, pictures: each ? Math.max(1, Math.floor((first ? FIRST : TURN) / each)) : first ? 2 : 4 };
  }
}
