// How much this machine can give to avatars right now. The page comes first: whatever they take is measured, what
// the graphics chip and the page's own thread spend on them and how the page's frames do, and under pressure
// there are fewer and simpler pictures. Never slower ones: time always passes in full (life.js).
//
// No page in here, so that a test can play one.

/**
 * From everything there is down to hardly anything. `level` is how fine a picture is (stage.js: 0 is the best), `most`
 * how many of them a second anybody gets, and `still` how wide somebody idle has to be to breathe at all. Pictures get
 * simpler before there are fewer, and whoever cannot move smoothly rather stands still.
 */
export const STEPS = [
  { level: 0, most: 60, still: 0 },
  { level: 1, most: 60, still: 0 },
  { level: 2, most: 60, still: 0 },
  { level: 2, most: 30, still: 0 },
  { level: 2, most: 30, still: 100 },
  { level: 2, most: 30, still: Infinity },
  { level: 2, most: 20, still: Infinity },
];
const LAST = STEPS.length - 1;
const FEWER = STEPS.findIndex(({ most }) => most < STEPS[0].most);

const WINDOW = 400; // look at so many milliseconds before deciding anything
const CHIP = { most: 0.3, few: 0.1 }; // the share of the graphics chip's time that is too much, and that is little
const MAIN = { most: 0.42, few: 0.22 }; // the same for the page's own thread
const LATE = { most: 0.25, few: 0.08 }; // and the share of frames that come late
// And of the turns that had no room for everybody: some would move and others not, and that looks worse than less for all.
const SHORT = { most: 0.3, few: 0.1 };
const OURS = 0.04; // somebody who takes less than this of both is not why frames are late
const PATIENCE = { least: 2500, most: 80_000 }; // how long it must go well before there is more
const RECENT = 15; // frames to tell from what is usual
const EACH = 1e5; // handing a picture over costs as much as this many pixels, however small it is
const SHARE = 0.22; // how much of a frame the chip may work for avatars
const TURN = 0.4; // how much of a frame the page's thread may work for them, and for somebody nobody has seen yet, in ms
const FIRST = 6;
const CHEAP = 0.2; // milliseconds a picture takes, as long as nobody knows
const LEAST = 0.05; // nothing takes no time

const LATELY = 120; // turns that say what the page's thread spends,
const LOOK = 8; // looked at after so many
const SAME = 4; // and believed once there are so many with as many pictures
/**
 * What a chip can do shows in the quickest of its last few pictures. The slow ones say that somebody else was at it
 * too, or that it had so little to do that it took its time: whoever gives it less because of that makes it slower.
 */
const FEW = 4;
const OWED = 16; // turns the chip may still owe an answer for
const SURE = 3; // answers before anybody believes them: the first pictures wake the chip up
const ONCE = 25; // milliseconds a turn counts for at most: longer ones were held up by something else

/** Where to start: an Android phone starts modestly and earns more, everybody else the other way round. */
export const startFor = ({ coarse, cores = 8, memory }) => {
  // Safari says four cores for every iPhone there is, and nothing about memory. They are all quick.
  if (coarse) return memory ? (cores <= 4 || memory <= 4 ? 2 : 1) : 0;
  return cores <= 2 || memory <= 2 ? 2 : 0;
};

export class Pace {
  constructor(step = 0) {
    this.step = step;
    this.usual = 1000 / 60; // how long a frame of this screen takes
    this.frames = []; // and the last few did
    this.patience = PATIENCE.least * (step ? 1.5 : 1);
    this.good = 0; // how long it has gone well
    this.raised = -Infinity; // when there was more, last
    this.now = 0;
    this.pixels = step ? 6e5 : 2.5e6; // for a frame, as long as nobody knows what a pixel costs
    this.told = 0; // how often the chip said what it took
    this.price = []; // milliseconds of the chip for a million pixels, at each level
    this.last = []; // what its last pictures say about that
    this.each = undefined; // milliseconds of the page's thread for a picture,
    this.turn = 0; // and for handing over anything at all, whatever it is
    this.lately = []; // the last ones: { pictures, main }
    this.turned = 0;
    this.level = STEPS[step].level; // how simple pictures are
    this.owed = []; // what the chip has not answered for yet: { pixels, pictures, level }
    this.sent = false; // whether anything was drawn in the frame before
    this.#clear();
  }
  #clear() {
    this.seen = { time: 0, frames: 0, late: 0, chip: 0, main: 0, pictures: 0, turns: 0, narrow: 0, crowded: 0 };
  }
  get plan() {
    return { ...STEPS[this.step], level: this.level };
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
    // An answer that took longer than all it is judged by is no hiccup: whatever was known before is out of date.
    const before = chip > WINDOW ? [] : (this.last[level] ?? []);
    this.last[level] = [(chip / pixels) * 1e6, ...before].slice(0, FEW);
    this.price[level] = Math.min(...this.last[level]);
    this.told++;
    if (this.told > SURE) this.seen.chip += (this.price[level] * pixels) / 1e6;
  }
  /** A frame came this long after the one before it. */
  #took(took) {
    // A screen that slows down to save power is not late; it only takes a while to believe it.
    // Safari's frames come early and late by some milliseconds in turn, so the shortest one says nothing.
    this.frames.push(took);
    if (this.frames.length > RECENT) this.frames.shift();
    const middle = this.frames.toSorted((a, b) => a - b)[this.frames.length >> 1];
    this.usual = Math.max(4, Math.min(34, middle, this.usual * 1.003));
    this.seen.frames++;
    const late = took > this.usual * 1.7;
    if (late) this.seen.late++;
    if (this.sent) this.pixels = Math.max(1.5e5, Math.min(6e6, this.pixels * (late ? 0.8 : 1.05)));
    this.sent = false;
  }
  /**
   * What a turn cost the page's thread, and how much it asked of the chip. `short` says what there was not enough of for
   * everybody: 'pixels' or 'pictures'.
   */
  drew({ main, pictures, pixels, short }) {
    this.seen.main += Math.min(main, ONCE);
    if (!pictures) return;
    this.seen.turns++;
    // How many there is room for is only a guess until somebody knows what they cost.
    if (short === 'pixels' && this.told > SURE) this.seen.narrow++;
    if (short === 'pictures' && this.each) this.seen.crowded++;
    this.seen.pictures += pictures;
    this.lately.push({ pictures, main });
    if (this.lately.length > LATELY) this.lately.shift();
    if (++this.turned % LOOK === 0) this.#weigh();
    this.sent = true;
    this.owed.push({ pixels, pictures, level: this.plan.level });
    if (this.owed.length <= OWED) return;
    // It no longer answers (clock.js), so what it said when it had just woken up is worth nothing.
    this.owed.shift();
    this.told = 0;
    this.price = [];
    this.last = [];
  }

  /**
   * How much of a turn is for every picture in it, and how much for the turn itself: turns with few pictures against
   * turns with many. Only the quicker half of each counts, because the slow ones also did something else, like taking
   * in the hairs of somebody new. As long as all have as many pictures nobody can tell. Then a picture is taken for a
   * cheap one: whoever thinks they are dear draws one at a time, and never finds out.
   */
  #weigh() {
    const long = [];
    for (const { pictures, main } of this.lately) {
      long[pictures] ??= [];
      long[pictures].push(main);
    }
    const known = [];
    for (const [pictures, all] of long.entries()) {
      if (!(all?.length >= SAME)) continue;
      const quick = all.sort((a, b) => a - b).slice(0, Math.ceil(all.length / 2));
      known.push([pictures, quick.reduce((sum, one) => sum + one, 0) / quick.length]);
    }
    if (!known.length) return;
    const [[few, short], [many, most]] = [known[0], known.at(-1)];
    const slope = many > few ? (most - short) / (many - few) : CHEAP;
    this.each = Math.max(LEAST, Math.min(most / many, slope));
    this.turn = Math.max(0, most - this.each * many);
  }

  /** What share of the time they took and so on, each with what it may be and whether simpler pictures help. */
  #shares() {
    const { time, frames, late, chip, main, turns, narrow, crowded } = this.seen;
    const ours = !this.told || chip / time > OURS || main / time > OURS;
    return [
      [chip / time, CHIP, true],
      [narrow / (turns || 1), SHORT, true],
      [frames > 5 && ours ? late / frames : 0, LATE, true],
      [main / time, MAIN],
      [crowded / (turns || 1), SHORT],
    ];
  }
  #judge() {
    const { time, pictures } = this.seen;
    const shares = this.#shares();
    this.#clear();
    // Who draws nothing learns nothing: while a page opens many a frame is late.
    if (!pictures) return;
    if (shares.some(([share, { most }]) => share > most)) {
      const helps = shares.some(([share, { most }, simpler]) => simpler && share > most);
      // The page's own thread takes as long over simple pictures as over fine ones: there fewer come first.
      const fewer = !helps && this.step < FEWER;
      this.#lower(shares.some(([share, limit]) => limit !== SHORT && share > limit.most * 2) ? 2 : 1);
      if (fewer) this.step = Math.max(this.step, FEWER);
      else this.level = Math.max(this.level, this.#simple);
      return;
    }
    this.good = shares.every(([share, { few }]) => share <= few) ? this.good + time : 0;
    if (this.good >= this.patience && this.step) this.#raise();
  }
  get #simple() {
    return STEPS[this.step].level;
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
    this.level = Math.min(this.level, this.#simple);
  }

  /** What a picture so many device pixels wide is reckoned at. */
  static size = (wide) => wide * wide + EACH;
  /** What this frame may ask for: pixels of the chip, and pictures of the page's thread. */
  room(first) {
    const { price, plan, usual, each, turn } = this;
    const known = price[plan.level] ?? Math.max(0, ...price.filter(Boolean));
    const pixels = known ? ((usual * SHARE) / known) * 1e6 : this.pixels;
    return {
      pixels,
      pictures: each ? Math.max(1, Math.floor((first ? FIRST : usual * TURN + turn) / each)) : first ? 2 : 4,
    };
  }
}
