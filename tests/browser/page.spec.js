// The page goes first: what avatars do while somebody scrolls, taps, types, closes a part of the page or comes back.
import { devices } from '@playwright/test';
import { expect, painted, test } from './fixtures.js';

test.beforeEach(async ({ page }) => painted(page));

const show = (page, html) =>
  page.evaluate(async (html) => {
    document.body.innerHTML = html;
    const all = [...document.querySelectorAll('agent-avatar')];
    const drawn = (a) => a.shadowRoot.firstElementChild.hasAttribute('data-drawn');
    const seen = all.filter((a) => a.getBoundingClientRect().top < innerHeight);
    while (!seen.every(drawn)) await new Promise((r) => setTimeout(r, 30));
  }, html);
/** How many pictures there were in the time from `from` to `to`, in milliseconds after now. */
const pictures = (page, from, to) =>
  page.evaluate(
    async ([from, to]) => {
      const start = performance.now();
      await new Promise((r) => setTimeout(r, to));
      return chip.pictures.filter((at) => at > start + from && at < start + to).length;
    },
    [from, to],
  );
const BUSY = '<agent-avatar variant="bloop" state="working" size="48"></agent-avatar>';
const LONG = '<div style="height:4000px"></div>';

test('while somebody scrolls nothing is drawn and nothing is measured, and then it goes on', async ({ lib }) => {
  await show(lib, `<div style="position:fixed">${BUSY}</div>${LONG}`);
  expect(await pictures(lib, 0, 800)).toBeGreaterThan(3);
  await lib.mouse.move(400, 300);
  await lib.evaluate(() => {
    window.asked = 0;
    window.scrolls = [];
    addEventListener('scroll', () => scrolls.push(performance.now()));
  });
  for (let i = 0; i < 14; i++) {
    await lib.mouse.wheel(0, 40);
    await lib.waitForTimeout(30);
  }
  const during = await lib.evaluate(() => {
    const [first, last] = [scrolls[0], scrolls.at(-1)];
    return [scrolls.length, chip.pictures.filter((at) => at > first + 20 && at < last + 100).length, asked];
  });
  expect(during[0]).toBeGreaterThan(5);
  expect(during.slice(1)).toEqual([0, 0]);
  expect(await pictures(lib, 300, 1300)).toBeGreaterThan(3);
});

test('a page that scrolls by itself, to follow a text, does not stop anybody', async ({ lib }) => {
  await show(lib, `<div style="position:fixed">${BUSY}</div>${LONG}`);
  await lib.evaluate(() => setInterval(() => scrollBy(0, 3), 40));
  expect(await pictures(lib, 300, 1300)).toBeGreaterThan(3);
});

test('who scrolls into view gets a picture while the page still scrolls', async ({ lib }) => {
  const rows = Array.from({ length: 30 }, () => `<div style="height:120px">${BUSY}</div>`).join('');
  await show(lib, rows);
  const empty = await lib.evaluate(async () => {
    dispatchEvent(new WheelEvent('wheel'));
    let most = 0;
    for (let i = 0; i < 60; i++) {
      scrollBy(0, 25);
      dispatchEvent(new WheelEvent('wheel'));
      await new Promise(requestAnimationFrame);
      const seen = [...document.querySelectorAll('agent-avatar')].filter((a) => {
        const { top, bottom } = a.getBoundingClientRect();
        return bottom > 0 && top < innerHeight;
      });
      const bare = seen.filter((a) => !a.shadowRoot.firstElementChild.hasAttribute('data-drawn'));
      most = Math.max(most, bare.length);
    }
    return most;
  });
  expect(empty).toBeLessThanOrEqual(1);
});

test('on a chip that needs a fifth of a second for a picture a hello takes as long as on a fast one', async ({
  lib,
}) => {
  await show(lib, '<agent-avatar variant="bloop" size="96"></agent-avatar>');
  const [took, drawn] = await lib.evaluate(async () => {
    const wide = 96 * devicePixelRatio * 1.44;
    chip.cost = [0, 1, 2].map(() => (200 * 1e6) / wide ** 2);
    const avatar = document.querySelector('agent-avatar');
    const { dataset } = avatar.shadowRoot.firstElementChild;
    while (dataset.act) await new Promise((r) => setTimeout(r, 5));
    avatar.greet();
    const start = performance.now();
    while (dataset.act) await new Promise((r) => setTimeout(r, 5));
    return [performance.now() - start, chip.pictures.filter((at) => at > start).length];
  });
  // From a wink, 0.95 seconds, to a wave, 1.4, and the last picture.
  expect(took).toBeGreaterThan(900);
  expect(took).toBeLessThan(1750);
  expect(drawn).toBeLessThan(10);
});

test('typing halves their pictures, and they do not stop', async ({ lib }) => {
  await show(lib, `<input style="position:fixed" /><div style="position:fixed;top:40px">${BUSY}</div>${LONG}`);
  await lib.locator('input').focus();
  // An answer comes in below at the same time, and the page follows it.
  await lib.evaluate(() => setInterval(() => scrollBy(0, 3), 40));
  const typing = lib.keyboard.type('a text that takes a second to type', { delay: 50 });
  const during = await pictures(lib, 200, 1200);
  await typing;
  expect(during).toBeGreaterThan(1);
  expect(during).toBeLessThanOrEqual(33);
});

test('a part of the page that is closed or faded out rests, and wakes up again', async ({ lib }) => {
  await show(lib, `<div id="part">${BUSY}</div>`);
  for (const style of ['visibility:hidden', 'opacity:0', 'display:none']) {
    await lib.evaluate((style) => {
      document.getElementById('part').style = style;
    }, style);
    await lib.waitForTimeout(1500);
    expect(await pictures(lib, 0, 700), style).toBe(0);
    await lib.evaluate(() => {
      document.getElementById('part').style = '';
    });
    expect(await pictures(lib, 0, 2000), style).toBeGreaterThan(3);
  }
});

test('nothing is drawn once the page is put aside', async ({ lib }) => {
  await show(lib, BUSY);
  await lib.evaluate(() => dispatchEvent(new Event('pagehide')));
  expect(await pictures(lib, 60, 800)).toBe(0);
  await lib.evaluate(() => dispatchEvent(new Event('pageshow')));
  expect(await pictures(lib, 0, 1000)).toBeGreaterThan(3);
});

test('back on the page everybody shows the last picture at once', async ({ lib }) => {
  const names = ['bloop', 'teddy', 'neko', 'boo'];
  const html = names.map((name) => `<agent-avatar variant="${name}" size="48"></agent-avatar>`).join('');
  await show(lib, html);
  const [away, back, twice] = await lib.evaluate(async (html) => {
    const filled = () =>
      [...document.querySelectorAll('agent-avatar')].map((a) => {
        const { width, height } = a.shadowRoot.querySelector('.art');
        const { data } = a.shadowRoot.querySelector('.art').getContext('2d').getImageData(0, 0, width, height);
        return data.some(Boolean);
      });
    // After the layout, before anything is painted.
    const laidOut = () => new Promise((r) => requestAnimationFrame(() => new ResizeObserver(r).observe(document.body)));
    const old = [...document.querySelectorAll('agent-avatar')];
    document.body.innerHTML = '';
    await new Promise((r) => setTimeout(r, 300));
    const away = old.map((a) => a.shadowRoot.querySelector('.art') === null);
    document.body.innerHTML = html;
    await laidOut();
    const back = filled();
    // The old ones have no canvas any more, and get a new one.
    document.body.append(...old);
    await laidOut();
    return [away, back, filled()];
  }, html);
  expect(away).toEqual([true, true, true, true]);
  expect(back).toEqual([true, true, true, true]);
  expect(twice).toEqual(Array(8).fill(true));
});

test('new ones are met one at a time, those on screen first', async ({ lib }) => {
  const seen = ['bloop', 'teddy', 'neko', 'boo'];
  const near = ['octo', 'rex'];
  const one = (variant) => `<agent-avatar variant="${variant}" size="48"></agent-avatar>`;
  await lib.evaluate(
    (html) => {
      document.body.innerHTML = html;
    },
    `<div style="position:absolute;top:900px">${near.map(one).join('')}</div>${seen.map(one).join('')}${LONG}`,
  );
  await expect.poll(() => lib.evaluate(() => chip.met.length)).toBe(6);
  const met = await lib.evaluate(() => chip.met);
  expect(met.map(([, name]) => name).slice(0, 4)).toEqual(seen);
  expect(new Set(met.map(([at]) => Math.round(at))).size).toBeGreaterThan(4);
  // Nobody sees those below, so they have one picture and stand still.
  expect(
    await lib.evaluate(() =>
      [...document.querySelectorAll('agent-avatar')].map((a) => a.shadowRoot.firstElementChild.dataset.off),
    ),
  ).toEqual(['', '', undefined, undefined, undefined, undefined]);
});

test('moving an avatar keeps its picture', async ({ lib }) => {
  await show(lib, `<div id="a">${BUSY}</div><div id="b"></div>`);
  const same = await lib.evaluate(() => {
    const avatar = document.querySelector('agent-avatar');
    const canvas = avatar.shadowRoot.querySelector('.art');
    document.getElementById('b').append(avatar);
    return avatar.shadowRoot.querySelector('.art') === canvas && canvas.width > 1;
  });
  expect(same).toBe(true);
});

test('a list of forty small idle ones takes a few pictures a second', async ({ lib }) => {
  await show(lib, '<agent-avatar variant="bloop" size="28"></agent-avatar>'.repeat(40));
  await lib.waitForTimeout(2500);
  expect(await pictures(lib, 0, 5000)).toBeLessThan(5 * 30);
});

test('following the pointer asks the page where things are a few times a second, not for every move', async ({
  lib,
}) => {
  await show(lib, '<agent-avatar variant="bloop" size="96" watch></agent-avatar>'.repeat(3));
  await lib.evaluate(() => {
    window.asked = 0;
  });
  const start = Date.now();
  for (let i = 0; i < 60; i++) await lib.mouse.move(300 + i * 3, 300 + (i % 7));
  const seconds = (Date.now() - start) / 1000;
  expect(await lib.evaluate(() => asked)).toBeLessThanOrEqual(3 * (seconds * 4 + 2));
});

test('badges and sparkles only move what the page does not have to paint, and nothing off screen', async ({ lib }) => {
  const states = ['idle', 'working', 'attention', 'done', 'sleeping', 'error'];
  const all = (top) =>
    `<div style="position:absolute;top:${top}px">${states
      .map((state) => `<agent-avatar state="${state}" size="48"></agent-avatar>`)
      .join('')}</div>`;
  const moving = () =>
    lib.evaluate(() =>
      [...document.querySelectorAll('agent-avatar')].map((a) =>
        a.shadowRoot
          .getAnimations({ subtree: true })
          .filter((one) => one.playState === 'running')
          .flatMap((one) => one.effect.getKeyframes().flatMap((frame) => Object.keys(frame))),
      ),
    );
  await show(lib, all(0));
  const extra = ['offset', 'computedOffset', 'easing', 'composite', 'opacity', 'transform'];
  const now = await moving();
  expect(now.flat().filter((name) => !extra.includes(name))).toEqual([]);
  expect(now[0]).toEqual([]);
  expect(now[1].length).toBeGreaterThan(0);
  // Another state: the old badge fades, the new one pops in.
  await lib.evaluate(() => {
    for (const a of document.querySelectorAll('agent-avatar')) a.setAttribute('state', 'working');
  });
  expect((await moving()).flat().filter((name) => !extra.includes(name))).toEqual([]);
  await lib.evaluate((html) => {
    document.body.innerHTML = html;
  }, all(5000));
  await expect.poll(async () => (await moving()).flat().length).toBe(0);
});

test.describe('on a phone', () => {
  const { userAgent, viewport, deviceScaleFactor, isMobile, hasTouch } = devices['Pixel 7'];
  test.use({ userAgent, viewport, deviceScaleFactor, isMobile, hasTouch });

  /** Taps a button with a toy in it, and tells when the pictures after that came. */
  const tapped = async (page, opens) => {
    await show(page, `<button style="padding:20px">${BUSY.replace('>', ' area="button">')}</button>${BUSY}`);
    await page.waitForTimeout(1000);
    await page.evaluate((opens) => {
      addEventListener('click', () => {
        window.tapped = performance.now();
        if (opens) history.pushState({}, '', '?opened');
      });
    }, opens);
    await page.locator('button').tap();
    await page.waitForTimeout(1500);
    return page.evaluate(() => chip.pictures.filter((at) => at > tapped).map((at) => at - tapped));
  };
  test('a tap that opens a page waits for no picture', async ({ lib }) => {
    const after = await tapped(lib, true);
    expect(after[0]).toBeGreaterThan(250);
    expect(after.length).toBeGreaterThan(3);
  });
  test('a tap that opens none is answered at once', async ({ lib }) => {
    const after = await tapped(lib, false);
    expect(after[0]).toBeGreaterThan(50);
    expect(after[0]).toBeLessThan(200);
  });

  const step = (page) => page.evaluate(async () => (await import('/src/core/loop.js')).paceNow().step);
  test('it starts modestly and earns more, or gives up more', async ({ lib }) => {
    await show(lib, BUSY.repeat(6));
    const start = await step(lib);
    expect(start).toBeGreaterThan(0);
    await expect.poll(() => step(lib), { timeout: 20_000 }).toBeLessThan(start);
    await lib.evaluate(() => {
      chip.cost = [4000, 2000, 900];
    });
    await expect.poll(() => step(lib), { timeout: 5000 }).toBeGreaterThan(start);
    // Before anybody gets fewer pictures they are no longer drawn bigger than they are shown.
    expect(await lib.evaluate(() => Math.min(...chip.fine))).toBeLessThan(0.2);
  });
});

test('a picture has twice the pixels of a plain screen, more once somebody zooms in, and none to spare on a slow chip', async ({
  lib,
}) => {
  await show(lib, '<agent-avatar variant="bloop" state="working" size="100"></agent-avatar>');
  const wide = () =>
    lib.evaluate(() => document.querySelector('agent-avatar').shadowRoot.querySelector('.art').width / 144);
  await expect.poll(wide).toBeCloseTo(2, 1);
  const session = await lib.context().newCDPSession(lib);
  await session.send('Emulation.setPageScaleFactor', { pageScaleFactor: 3 });
  await expect.poll(wide).toBeCloseTo(3, 1);
  await session.send('Emulation.setPageScaleFactor', { pageScaleFactor: 1 });
  await expect.poll(wide).toBeCloseTo(2, 1);
  await lib.evaluate(() => {
    chip.cost = [2000, 2000, 2000];
  });
  await expect.poll(wide).toBeCloseTo(1, 1);
});
