// The <agent-avatar> element. See src/index.js for registration.
//
// Performance model:
// - The figure is a picture on a canvas, drawn by one shared graphics context (plush/stage.js) and only
//   when something about it moved. Off screen nothing is drawn.
// - Hops, breaths, shadow, badges and sparkles are HTML layers animating only transform and opacity,
//   so they run on the compositor with no repaint.
// - size <= 32 enables lite mode (see core/styles.js).

import { CHARACTERS, VARIANTS } from './characters/index.js';
import { COLORS } from './core/colors.js';
import { Life } from './core/life.js';
import { BADGES, SPARKS, STATES } from './core/parts.js';
import { BASE } from './core/styles.js';
import { able } from './plush/stage.js';

const LITE_MAX = 32;

// Registered colors let the palette cross-fade between states.
if (typeof CSS !== 'undefined' && CSS.registerProperty) {
  for (const name of ['--a', '--b', '--glow']) {
    try {
      CSS.registerProperty({ name, syntax: '<color>', inherits: true, initialValue: 'transparent' });
    } catch {
      // already registered (hot reload, second copy of the lib)
    }
  }
}

const sheet = typeof CSSStyleSheet === 'undefined' ? null : new CSSStyleSheet();
sheet?.replaceSync(BASE);

let template;
const drawing = () => {
  template ??= Object.assign(document.createElement('template'), {
    innerHTML:
      `<div class="root" role="img"><div class="shadow"></div><div class="bob"><div class="squash">` +
      `<canvas class="art" aria-hidden="true"></canvas></div>${BADGES}</div>${SPARKS}</div>`,
  });
  return template.content.cloneNode(true);
};

// One observer for every avatar: pause animations and moments while offscreen.
const io =
  typeof IntersectionObserver !== 'undefined' &&
  new IntersectionObserver((entries) => {
    for (const e of entries) e.target.show(e.isIntersecting);
  });

// How wide each avatar really is: `size` may be any CSS length, or left to the page.
const ro =
  typeof ResizeObserver !== 'undefined' &&
  new ResizeObserver((entries) => {
    for (const e of entries) e.target.measure();
  });

// ponytail: read at render time, a live OS toggle applies on next update.
const reducedMotion = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

// Lets the module load during SSR / in Node, where HTMLElement does not exist.
const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;

const HEARD = ['pointerenter', 'pointermove', 'pointerleave', 'pointerdown', 'pointerup', 'pointercancel', 'focusin'];

const put = (dataset, name, value) => {
  if (value) dataset[name] = value;
  else delete dataset[name];
};

export class AgentAvatar extends Base {
  static observedAttributes = ['variant', 'state', 'color', 'size', 'badge', 'watch', 'area', 'label'];
  #root;
  #life;
  /** What has to be hovered or pressed: the avatar, or the ancestor that `area` names. */
  #area;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.#sync();
    this.measure();
    if (io) io.observe(this);
    if (ro) ro.observe(this);
    this.#listen();
  }

  disconnectedCallback() {
    if (io) io.unobserve(this);
    if (ro) ro.unobserve(this);
    this.#hear(false);
    this.show(false);
  }

  #listen() {
    const selector = this.getAttribute('area');
    const area = (selector && this.closest(selector)) || this;
    if (area === this.#area) return;
    this.#hear(false);
    this.#area = area;
    this.#hear(true);
  }

  #hear(on) {
    const area = this.#area;
    if (!area) return;
    const change = on ? 'addEventListener' : 'removeEventListener';
    for (const type of HEARD) area[change](type, this, { passive: true });
    if (!on) this.#area = undefined;
  }

  /** Whether it answers to anybody right now. */
  get #lively() {
    return !!this.#life && this.#life.state !== 'sleeping' && !reducedMotion?.matches;
  }

  /** The pointer over the avatar (or its `area`): it greets, turns towards it and gives way when pressed. */
  handleEvent(e) {
    if (!this.#lively) return;
    const life = this.#life;
    // Reached with the keyboard: a hello, and nothing to look at.
    if (e.type === 'focusin') return e.target.matches?.(':focus-visible') ? this.greet() : undefined;
    if (e.type === 'pointerenter') this.greet();
    if (e.type === 'pointerleave') {
      life.near = false;
      life.squeeze(0);
      if (!life.watching) life.lookAhead();
      return;
    }
    if (e.type === 'pointerdown') life.squeeze(1);
    if (e.type === 'pointerup' || e.type === 'pointercancel') {
      life.squeeze(0);
      life.act('laugh');
    }
    life.near = true;
    life.lookAt(e.clientX, e.clientY);
  }

  /** Says hello: a laugh, a wink, a twirl. The pointer arriving does this; call it yourself for the same. */
  greet() {
    if (this.#lively) this.#life.hello();
  }

  /** On screen or not: only avatars somebody can see move, blink and look around. */
  show(visible) {
    this.#life?.show(visible, !!reducedMotion?.matches);
    this.#watch();
  }

  /** Reads how wide it is on the page. */
  measure() {
    this.#life?.resize(this.offsetWidth);
  }

  #watch() {
    const life = this.#life;
    life?.watch(!!life.visible && !life.calm && this.hasAttribute('watch'));
  }

  attributeChangedCallback() {
    if (this.#root || this.isConnected) this.#sync();
  }

  /** The first time: the drawing, and the life in it. */
  #build() {
    this.shadowRoot.adoptedStyleSheets = [sheet];
    this.shadowRoot.replaceChildren(drawing());
    this.#root = this.shadowRoot.firstElementChild;
    this.#life = new Life(this.#root, this.#root.querySelector('.art'));
    // Without graphics there is still somebody: a plain round friend in the right colour.
    this.#root.toggleAttribute('data-plain', !able());
  }

  /** Who it is, and in which colour. Somebody new pops in. */
  #dress() {
    const { dataset, style } = this.#root;
    const life = this.#life;
    const variant = this.getAttribute('variant');
    const character = CHARACTERS[VARIANTS.includes(variant) ? variant : 'mochi'];
    const named = this.getAttribute('color');
    const color = COLORS[named] ? named : undefined;
    const met = !!life.character;
    put(dataset, 'm', character.motion);
    put(dataset, 'r', character.resting);
    if (life.dress(character, color) && met && !reducedMotion?.matches) life.act('pop');
    for (const [i, hex] of COLORS[color ?? character.color].entries()) style.setProperty(`--c${i + 1}`, hex);
  }

  /** How big: a number means pixels, anything else is CSS. */
  #fit() {
    const size = this.getAttribute('size');
    if (size) this.style.setProperty('--size', /^\d+(\.\d+)?$/.test(size) ? `${size}px` : size);
    else this.style.removeProperty('--size');
    const px = size && /^\d+(\.\d+)?(px)?$/.test(size) ? parseFloat(size) : Infinity;
    this.#root.toggleAttribute('data-lite', px <= LITE_MAX || !!reducedMotion?.matches);
    if (this.isConnected) this.measure();
  }

  #sync() {
    if (!this.#root) this.#build();
    const asked = this.getAttribute('state');
    const state = STATES.includes(asked) ? asked : 'idle';
    this.#dress();
    this.#life.feel(state);
    this.#root.setAttribute('aria-label', this.getAttribute('label') ?? `Agent ${state}`);
    put(this.#root.dataset, 'badge', this.getAttribute('badge') === 'off' ? 'off' : undefined);
    if (this.isConnected) this.#listen();
    this.#watch();
    this.#fit();
  }
}
