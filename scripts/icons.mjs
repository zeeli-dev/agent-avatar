// Renders the favicons in docs/ from Bloop, the face of the project.
// Usage: node scripts/icons.mjs   (needs `pnpm exec playwright install chromium` once)
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { openStudio, step } from './studio.mjs';

const write = (name, data) => writeFileSync(resolve(import.meta.dirname, '../docs', name), data);
const studio = await openStudio();

/** Bloop, `avatar` wide in a square of `size`, both in CSS pixels. */
const render = async (size, avatar, { scale = 1, bg = 'transparent' } = {}) => {
  const page = await studio.scene(
    size,
    size,
    `<agent-avatar variant="bloop" size="${avatar}" style="translate:0 2%"></agent-avatar>`,
    { scale, style: `background:${bg};display:grid;place-items:center` },
  );
  await step(page, 900);
  const png = await page.screenshot({ omitBackground: bg === 'transparent' });
  await page.close();
  return png;
};

// Apple touch icons get an opaque background; iOS fills transparency with black.
const bg = 'radial-gradient(100% 100% at 50% 30%,#2b3140,#0f1014)';
write('apple-touch-icon.png', await render(180, 148, { bg }));
write('icon-192.png', await render(192, 158, { bg }));
write('icon-512.png', await render(512, 420, { bg }));

// In a tab: small enough for the big face of lite mode. The .svg only carries the picture, twice as sharp.
const tab = (await render(32, 27, { scale: 2 })).toString('base64');
write(
  'favicon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><title>Agent Avatar</title><image width="64" height="64" href="data:image/png;base64,${tab}"/></svg>\n`,
);

// favicon.ico: a single 32x32 PNG wrapped in an ICO container.
const png = await render(32, 27);
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6);
header.writeUInt8(32, 7);
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(png.length, 14);
header.writeUInt32LE(22, 18);
write('favicon.ico', Buffer.concat([header, png]));

await studio.close();
console.log('wrote favicon.svg, favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png');
