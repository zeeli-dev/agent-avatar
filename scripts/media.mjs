// Renders the README and social images into docs/assets/.
// Usage: node scripts/media.mjs [name...]   (needs ffmpeg and `pnpm exec playwright install chromium`)
// With names, such as `hero.gif colors.png`, it renders only those.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { CHARACTERS, COLORS, SETS, STATES, VARIANTS } from '../src/index.js';
import { openStudio, step } from './studio.mjs';

const out = (name) => resolve(import.meta.dirname, '../docs/assets', name);
mkdirSync(out('.'), { recursive: true });
const only = process.argv.slice(2);
const wanted = (name) => !only.length || only.includes(name);

const STYLE =
  'background:radial-gradient(120% 100% at 50% 0%,#23262f 0%,#0f1014 72%);color:#f0f2f4;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif';
const LABEL = {
  idle: 'Idle',
  working: 'Working',
  attention: 'Needs input',
  done: 'Done',
  sleeping: 'Sleeping',
  error: 'Error',
};
const studio = await openStudio();

async function still(file, width, height, html, scale = 1.5) {
  if (!wanted(file)) return;
  const page = await studio.scene(width, height, html, { scale, style: STYLE });
  await step(page, 900);
  await page.screenshot({ path: out(file) });
  await page.close();
}

/** `each` gets the page and how far the loop is, from 0 to 1, before every picture. */
async function animated(file, width, height, html, { seconds = 3.2, fps = 15, wide = 960, each = () => {} } = {}) {
  if (!wanted(file)) return;
  const page = await studio.scene(width, height, html, { style: STYLE, alive: true });
  const dir = mkdtempSync(join(tmpdir(), 'avatars-'));
  const frames = Math.round(seconds * fps);
  // The first round is not filmed: everybody gets into the swing, so the end meets the beginning.
  for (let i = 0; i < frames * 2; i++) {
    await each(page, (i % frames) / frames);
    await step(page, 1000 / fps);
    if (i >= frames) await page.screenshot({ path: join(dir, `${String(i - frames).padStart(4, '0')}.png`) });
  }
  await page.close();
  // Two passes: a palette made for these frames, then the pictures. No noise in the dither, it costs megabytes.
  execFileSync('ffmpeg', [
    ...['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', join(dir, '%04d.png')],
    '-vf',
    `scale=${wide}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=200:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`,
    ...['-loop', '0', out(file)],
  ]);
  rmSync(dir, { recursive: true, force: true });
}

const tag = (variant, state, size, color) =>
  `<agent-avatar variant="${variant}" state="${state}" size="${size}"${color ? ` color="${color}"` : ''}></agent-avatar>`;
const grid = (cols, gap, items) =>
  `<div style="display:grid;grid-template-columns:repeat(${cols},auto);gap:${gap};justify-content:center">${items}</div>`;
const center = (inner) => `<div style="height:100%;display:grid;place-items:center">${inner}</div>`;

// Hero: a small crowd that follows the pointer once around.
const crowd = 'fuzz telly teddy berry axo sunny yeti dona neko prickle quack batsy'.split(' ');
const CURSOR =
  '<svg id="cursor" width="30" height="36" viewBox="0 0 20 24" style="position:absolute;left:0;top:0"><path d="M2 1.5v18l4.8-4.3 3 6.8 3.2-1.4-3-6.6H17z" fill="#fff" stroke="#15161a" stroke-width="1.5" stroke-linejoin="round"/></svg>';
await animated(
  'hero.gif',
  1280,
  520,
  `<div id="crowd" style="height:100%">${center(
    grid(
      6,
      '26px 30px',
      crowd.map((v) => tag(v, 'idle', 170).replace('<agent-avatar', '<agent-avatar area="#crowd"')).join(''),
    ),
  )}${CURSOR}</div>`,
  {
    each: (page, t) =>
      page.evaluate((t) => {
        const x = 640 + 470 * Math.cos(t * 2 * Math.PI);
        const y = 262 + 150 * Math.sin(t * 2 * Math.PI);
        document.getElementById('cursor').style.translate = `${x}px ${y}px`;
        const move = new PointerEvent('pointermove', { clientX: x, clientY: y });
        document.getElementById('crowd').dispatchEvent(move);
      }, t),
  },
);

// States: four characters across the six states, with labels.
const header = STATES.map(
  (s) => `<div style="text-align:center;font-size:17px;font-weight:600;color:#a8adb4">${LABEL[s]}</div>`,
).join('');
const rows = ['bloop', 'axo', 'telly', 'fuzz']
  .map((v) => STATES.map((s) => `<div style="display:grid;place-items:center">${tag(v, s, 128)}</div>`).join(''))
  .join('');
await animated(
  'states.gif',
  1280,
  660,
  center(`<div style="display:grid;grid-template-columns:repeat(6,170px);gap:10px 26px">${header}${rows}</div>`),
);

// One strip per set. Drawn larger than shown, so they are sharp on every screen.
for (const set of SETS) {
  const members = VARIANTS.filter((v) => CHARACTERS[v].set === set.id);
  const cells = members
    .map(
      (v) => `<figure style="margin:0;display:grid;justify-items:center;gap:6px">${tag(v, 'idle', 128)}
      <figcaption style="font-size:15px;font-weight:600">${CHARACTERS[v].title}</figcaption></figure>`,
    )
    .join('');
  await still(
    `set-${set.id}.png`,
    1280,
    210,
    center(grid(members.length, members.length > 6 ? '0 26px' : '0 62px', cells)),
  );
}

// Colours: one character in the whole palette.
await still(
  'colors.png',
  1280,
  330,
  center(
    grid(
      6,
      '14px 66px',
      Object.keys(COLORS)
        .map(
          (c) =>
            `<figure style="margin:0;display:grid;justify-items:center;gap:2px">${tag('bloop', 'idle', 118, c)}<figcaption style="font-size:14px;color:#a8adb4">${c}</figcaption></figure>`,
        )
        .join(''),
    ),
  ),
);

// Social preview (GitHub repo card, Open Graph): 1280x640, under 1 MB.
const featured = 'quack telly teddy fuzz dona yeti prickle'.split(' ');
const wide = [140, 176, 206, 286, 186, 220, 146];
await still(
  'social-preview.png',
  1280,
  640,
  `<div style="height:100%;display:grid;align-content:center;justify-items:center;gap:34px">
    <div style="text-align:center">
      <div style="font-size:76px;font-weight:700;letter-spacing:-.03em">Agent Avatar</div>
      <div style="font-size:29px;color:#a8adb4;margin-top:8px">74 plush avatars for AI agents · avatars.zeeli.dev</div>
    </div>
    <div style="display:flex;align-items:flex-end;justify-content:center">
      ${featured.map((v, i) => tag(v, 'idle', wide[i]).replace(' variant', ` style="flex:none;margin:0 -${wide[i] * 0.08}px -${wide[i] * 0.13}px" variant`)).join('')}
    </div>
  </div>`,
  1,
);

await studio.close();
console.log(`wrote docs/assets: ${only.length ? only.join(', ') : 'everything'}`);
