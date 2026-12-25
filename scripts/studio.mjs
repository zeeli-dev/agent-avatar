// A place to take pictures: the library in a headless Chrome with the graphics chip switched on, and a
// clock and dice of our own, so the same script gives the same picture. Used by media.mjs and icons.mjs.
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const root = resolve(import.meta.dirname, '..');
const PORT = String(4400 + (process.pid % 500)); // one of its own, so that several can work side by side
const BIT = 17; // milliseconds of our clock, a frame
const URL = `http://localhost:${PORT}/tests/browser/blank.html`;

export async function openStudio() {
  const server = spawn(process.execPath, ['scripts/serve.mjs', PORT], { cwd: root, stdio: 'ignore' });
  const up = () =>
    fetch(URL).then(
      (r) => r.ok,
      () => false,
    );
  for (let i = 0; i < 50 && !(await up()); i++) await new Promise((r) => setTimeout(r, 100));
  const browser = await chromium.launch({
    args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
  });
  return {
    /** A page of `html`, with every avatar drawn. Without `alive`, nobody blinks or looks around. */
    async scene(width, height, html, { scale = 1, style = '', alive = false } = {}) {
      const reducedMotion = alive ? 'no-preference' : 'reduce';
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion });
      page.on('pageerror', (e) => {
        throw e;
      });
      await page.clock.install({ time: 0 });
      await page.addInitScript(() => {
        let seed = 7;
        Math.random = () => {
          seed = (seed * 16807) % 2147483647;
          return seed / 2147483647;
        };
      });
      await page.goto(URL);
      await page.waitForFunction(() => customElements.get('agent-avatar'));
      await page.clock.pauseAt(10_000);
      await page.evaluate(
        ({ html, style }) => {
          document.body.style.cssText = `margin:0;width:100vw;height:100vh;overflow:hidden;${style}`;
          document.body.innerHTML = html;
        },
        { html, style },
      );
      const waiting = () =>
        page.evaluate(
          () =>
            [...document.querySelectorAll('agent-avatar')].filter(
              (a) => !a.shadowRoot.firstElementChild.hasAttribute('data-drawn'),
            ).length,
        );
      // The clock is ours, but those who sew in the background take their time.
      const pass = async () => {
        await step(page, 100);
        await new Promise((r) => setTimeout(r, 20));
      };
      for (let i = 0; (await waiting()) && i < 1000; i++) await pass();
      // And the finer nets come after the first pictures.
      for (let i = 0; i < 25; i++) await pass();
      return page;
    },
    async close() {
      await browser.close();
      server.kill();
    },
  };
}

/** Lets `ms` pass: springs, faces and timers through the clock, the CSS animations by hand. */
export async function step(page, ms) {
  // The graphics chip keeps real time: it gets some after every bit, or avatars wait for their pictures and skip some.
  for (let left = ms; left > 0; left -= BIT) {
    await page.clock.runFor(Math.min(BIT, left));
    await new Promise((r) => setTimeout(r, 12));
  }
  await page.evaluate(() => {
    window.born ??= new WeakMap();
    const now = performance.now();
    for (const avatar of document.querySelectorAll('agent-avatar'))
      for (const animation of avatar.shadowRoot.getAnimations()) {
        if (!window.born.has(animation)) window.born.set(animation, now);
        animation.pause();
        animation.currentTime = now - window.born.get(animation);
      }
  });
}
