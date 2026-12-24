// Docs site logic: builds navigation and gallery from the registry, runs the playground.
import { CHARACTERS, COLORS, SETS, VARIANTS } from '../src/index.js';

const STATE_LABEL = {
  idle: 'Idle',
  working: 'Working',
  attention: 'Needs input',
  done: 'Done',
  sleeping: 'Sleeping',
  error: 'Error',
};
const $ = (id) => document.getElementById(id);
const chars = Object.values(CHARACTERS);
const colors = Object.keys(COLORS);
/** Sets the light a character stands in: its own colour, or the one it wears. */
const tint = (color) => `--tint:${COLORS[color][color === 'cloud' ? 2 : 1]}`;

// Sidebar gallery links + gallery sections, both from the registry.
$('nav-gallery').innerHTML = SETS.map(
  (set) => `
  <a class="link set" href="#set-${set.id}">${set.title}</a>
  ${chars
    .filter((c) => c.set === set.id)
    .map(
      (c) => `
    <a class="link sub" href="#${c.name}" data-name="${c.name} ${c.title.toLowerCase()}">
      <agent-avatar area="a" variant="${c.name}" size="18"></agent-avatar>${c.title}</a>`,
    )
    .join('')}`,
).join('');

$('gallery').innerHTML = SETS.map(
  (set) => `
  <section id="set-${set.id}">
    <h2>${set.title}</h2>
    <div class="grid">${chars
      .filter((c) => c.set === set.id)
      .map(
        (c) => `
      <article class="card" id="${c.name}">
        <div class="stage" style="${tint(c.color)}">
          <span class="tag">${c.name}</span>
          <button type="button" class="try" data-try="${c.name}">Open in playground</button>
          <agent-avatar class="hero" area=".stage" variant="${c.name}" size="150"></agent-avatar>
        </div>
        <div class="body">
          <h3>${c.title}</h3><p>${c.description}</p>
          <div class="states">${Object.entries(STATE_LABEL)
            .map(
              ([s, l]) => `
            <figure><agent-avatar variant="${c.name}" state="${s}" size="48"></agent-avatar><figcaption>${l}</figcaption></figure>`,
            )
            .join('')}
          </div>
        </div>
      </article>`,
      )
      .join('')}
    </div>
  </section>`,
).join('');

// The shelf: a few big ones that follow the pointer. styles.css sizes them and says how many fit.
$('shelf').innerHTML = ['quack', 'telly', 'teddy', 'fuzz', 'dona', 'yeti', 'prickle']
  .map((v) => `<agent-avatar watch variant="${v}" label="${CHARACTERS[v].title}"></agent-avatar>`)
  .join('');
$('crowd').innerHTML = VARIANTS.map(
  (v, i) =>
    `<agent-avatar variant="${v}" state="${['idle', 'working', 'idle', 'attention', 'idle', 'done'][i % 6]}" size="48"></agent-avatar>`,
).join('');
$('api-variants').innerHTML = VARIANTS.map((v) => `<code>${v}</code>`).join(' · ');
$('api-colors').innerHTML = colors.map((c) => `<code>${c}</code>`).join(' · ');

// What they are made of, close up.
const CLOTHS = [
  ['Fur', 'fuzz', 'Long or short, combed downwards.'],
  ['Wool', 'squish', 'Curly fleece.'],
  ['Felt', 'maca', 'Short and dense. Good for feet and leaves.'],
  ['Knit', 'bean', 'Rows of stitches, for sweaters and scarves.'],
];
$('cloths').innerHTML = CLOTHS.map(
  ([title, v, text]) => `
  <figure>
    <div class="stage" style="${tint(CHARACTERS[v].color)}"><agent-avatar area=".stage" variant="${v}" label="${CHARACTERS[v].title}"></agent-avatar></div>
    <figcaption><b>${title}</b> ${text}</figcaption>
  </figure>`,
).join('');

// Tiny syntax highlighter for the docs' own snippets (html, js/jsx, sh). No dependency.
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const GRAMMAR = {
  js: /(?<c>\/\/[^\n]*)|(?<s>'[^'\n]*'|"[^"\n]*"|`[^`]*`)|(?<t><\/?[A-Za-z][\w-]*|\/?(?<!=)>)|(?<k>\b(?:import|export|from|function|return|const|let|new|if|else)\b)|(?<a>\b[a-z][\w-]*(?==))|(?<f>\b[A-Za-z_]\w*(?=\())|(?<n>\b\d+(?:\.\d+)?\b)|(?<p>=>|[{}()[\]=;,.])/g,
  sh: /(?<c>#[^\n]*)|(?<s>'[^'\n]*'|"[^"\n]*")|(?<k>^\s*[\w.-]+)|(?<a>\s--?[\w-]+)/gm,
};
GRAMMAR.html = GRAMMAR.js;
const highlight = (code) => {
  const re = GRAMMAR[code.dataset.lang];
  if (!re) return;
  const src = code.textContent;
  let out = '';
  let last = 0;
  for (const m of src.matchAll(re)) {
    const kind = Object.keys(m.groups).find((g) => m.groups[g] !== undefined);
    out += `${esc(src.slice(last, m.index))}<span class="tk-${kind}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  code.innerHTML = out + esc(src.slice(last));
};
document.querySelectorAll('code[data-lang]').forEach(highlight);
$('count').textContent = VARIANTS.length;

// Segmented controls.
const seg = (el, fn) =>
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    el.querySelectorAll('button').forEach((x) => {
      x.setAttribute('aria-pressed', x === b);
    });
    fn(b.dataset.v);
  });

// Gallery state: cycle or fixed.
const order = Object.keys(STATE_LABEL);
let mode = 'cycle';
let tick = 0;
const setGallery = (s) =>
  document.querySelectorAll('.hero').forEach((el) => {
    el.setAttribute('state', s);
  });
setGallery('idle');
setInterval(() => mode === 'cycle' && setGallery(order[++tick % order.length]), 2600);
seg($('state'), (v) => {
  mode = v;
  if (v !== 'cycle') setGallery(v);
});
seg($('theme'), (v) => (document.documentElement.dataset.theme = v));

// Playground.
const pg = { variant: 'bloop', state: 'working', color: '', size: 240 };
$('pg-color').innerHTML = ['', ...colors]
  .map(
    (c) =>
      `<button type="button" data-v="${c}" aria-pressed="${c === ''}" title="${c || 'Own colour'}" aria-label="${c || 'Own colour'}"${c ? ` style="--sw:${COLORS[c][1]}"` : ''}></button>`,
  )
  .join('');
const TREE = [
  ['Orchestrator', 'working'],
  ['Planner', 'done'],
  ['Coder', 'working'],
  ['Reviewer', 'attention'],
  ['Tester', 'idle'],
];
$('pg-variant').innerHTML = VARIANTS.map(
  (v) =>
    `<button type="button" data-v="${v}" aria-pressed="${v === pg.variant}" title="${CHARACTERS[v].title}" aria-label="${CHARACTERS[v].title}"><agent-avatar area="button" variant="${v}" size="32"></agent-avatar></button>`,
).join('');
$('pg-tree').innerHTML = TREE.map(
  ([n, s], i) =>
    `<div class="row${i ? ' child' : ''}"><agent-avatar state="${s}" size="28"></agent-avatar><span class="n">${n}</span><span class="s">${STATE_LABEL[s]}</span></div>`,
).join('');
const renderPg = () => {
  const el = $('pg');
  for (const a of [el, ...$('pg-tree').querySelectorAll('agent-avatar')]) {
    a.setAttribute('variant', pg.variant);
    if (pg.color) a.setAttribute('color', pg.color);
    else a.removeAttribute('color');
  }
  el.setAttribute('state', pg.state);
  el.setAttribute('size', pg.size);
  $('pg-stage').style.cssText = tint(pg.color || CHARACTERS[pg.variant].color);
  $('pg-size-out').textContent = pg.size;
  $('pg-size').value = pg.size;
  for (const [id, now] of [
    ['pg-variant', pg.variant],
    ['pg-color', pg.color],
  ])
    for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.v === now);
  const wears = pg.color ? ` color="${pg.color}"` : '';
  $('pg-code').textContent =
    `<agent-avatar variant="${pg.variant}" state="${pg.state}"${wears} size="${pg.size}"></agent-avatar>`;
  highlight($('pg-code'));
};
seg($('pg-variant'), (v) => {
  pg.variant = v;
  renderPg();
});
seg($('pg-state'), (v) => {
  pg.state = v;
  renderPg();
});
seg($('pg-color'), (v) => {
  pg.color = v;
  renderPg();
});
$('pg-size').addEventListener('input', (e) => {
  pg.size = +e.target.value;
  renderPg();
});
renderPg();

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-try]');
  if (!t) return;
  pg.variant = t.dataset.try;
  pg.color = t.dataset.color ?? '';
  renderPg();
  $('playground').scrollIntoView();
});

// Colours: one character at a time in all twelve.
const MODELS = ['bloop', 'fuzz', 'teddy', 'neko', 'dona', 'telly', 'turbo', 'pip'];
$('dress').innerHTML = MODELS.map(
  (v, i) => `<button type="button" aria-pressed="${!i}" data-v="${v}">${CHARACTERS[v].title}</button>`,
).join('');
$('dressed').innerHTML = colors
  .map(
    (c) =>
      `<button type="button" class="stage" style="${tint(c)}" data-color="${c}"><agent-avatar area="button" color="${c}" label="${c}"></agent-avatar><span>${c}</span></button>`,
  )
  .join('');
const dress = (v) => {
  for (const b of $('dressed').children) {
    b.dataset.try = v;
    b.firstElementChild.setAttribute('variant', v);
  }
};
dress(MODELS[0]);
seg($('dress'), dress);

// Copy buttons on code blocks.
document.querySelectorAll('pre').forEach((pre) => {
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'copy', textContent: 'Copy' });
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.querySelector('code').textContent);
      b.textContent = 'Copied';
    } catch {
      b.textContent = 'Select to copy';
    }
    setTimeout(() => (b.textContent = 'Copy'), 1400);
  });
  pre.append(b);
});

// Sidebar filter.
$('filter').addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase();
  document.querySelectorAll('#nav-gallery .sub').forEach((a) => {
    a.hidden = q && !a.dataset.name.includes(q);
  });
});

// Mobile menu.
$('menu').addEventListener('click', () => {
  const open = $('side').classList.toggle('open');
  $('menu').setAttribute('aria-expanded', open);
});
$('side').addEventListener('click', (e) => {
  if (!e.target.closest('a.link')) return;
  $('side').classList.remove('open');
  $('menu').setAttribute('aria-expanded', false);
});

// Scroll spy: highlight the section in view.
const links = new Map([...document.querySelectorAll('.side a.link')].map((a) => [a.getAttribute('href').slice(1), a]));
const spy = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach((a) => {
        a.removeAttribute('aria-current');
      });
      links.get(e.target.id)?.setAttribute('aria-current', 'true');
    }
  },
  { rootMargin: '-30% 0px -65% 0px' },
);
document.querySelectorAll('main section[id], .card[id]').forEach((el) => {
  spy.observe(el);
});
