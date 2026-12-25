// Who sews the characters, how often, and what the page notices of it.
import { expect, test } from './fixtures.js';

const addAt = (page, size, ...variants) =>
  page.evaluate(
    ([size, variants]) => {
      for (const variant of variants) {
        const a = document.createElement('agent-avatar');
        a.setAttribute('variant', variant);
        a.setAttribute('size', size);
        document.body.append(a);
      }
    },
    [size, variants],
  );
const add = (page, ...variants) => addAt(page, 64, ...variants);
const painted = (page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll('agent-avatar')].filter((a) => {
        const canvas = a.shadowRoot.querySelector('.art');
        const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
        return data.filter((v, i) => i % 4 === 3 && v > 200).length / (data.length / 4) > 0.15;
      }).length,
  );
/** How many nets there are once nobody is being sewn any more: a light one comes first, and a finer one after it. */
const allSewn = async (page, quiet = 1000) => {
  let last = -1;
  const calm = async () => {
    const now = await page.evaluate(() => nets);
    const same = now === last;
    last = now;
    return same;
  };
  await expect.poll(calm, { intervals: [quiet], timeout: 20_000 }).toBe(true);
  return last;
};
/** Counts the nets that are handed to the graphics chip, and the workers that were asked for. */
const count = (page) =>
  page.addInitScript(() => {
    window.nets = 0;
    window.workers = 0;
    const chip = WebGL2RenderingContext.prototype;
    const { bufferData } = chip;
    chip.bufferData = function (target, data, ...rest) {
      // The floors and the program's first try have short lists.
      if (target === this.ELEMENT_ARRAY_BUFFER && data.length > 0) nets++;
      bufferData.call(this, target, data, ...rest);
    };
    const { Worker } = window;
    if (Worker)
      window.Worker = class extends Worker {
        constructor(...all) {
          super(...all);
          workers++;
        }
      };
  });

test('those who look the same share what was sewn, and it is kept', async ({ page }) => {
  await count(page);
  await page.goto('/tests/browser/blank.html');
  await page.waitForFunction(() => customElements.get('agent-avatar'));
  await add(page, 'mochi');
  await expect.poll(() => painted(page), { timeout: 15_000 }).toBe(1);
  const before = await allSewn(page);
  expect(await page.evaluate(() => workers)).toBeGreaterThan(0);
  await add(page, 'mochi', 'mochi');
  await expect.poll(() => painted(page), { timeout: 15_000 }).toBe(3);
  await page.evaluate(() => document.body.replaceChildren());
  await add(page, 'mochi');
  await expect.poll(() => painted(page), { timeout: 15_000 }).toBe(1);
  expect(await allSewn(page)).toBe(before);
  await add(page, 'rolo');
  await expect.poll(() => painted(page), { timeout: 15_000 }).toBe(2);
  // So small a picture needs no finer one afterwards.
  expect(await allSewn(page)).toBe(before + 1);
});

const picture = (page) =>
  page.evaluate(() => document.querySelector('agent-avatar').shadowRoot.querySelector('.art').toDataURL());

test('somebody big is there from a light net, and drawn anew from a finer one', async ({ page }) => {
  await count(page);
  // Whoever stands still is drawn once, unless there is something new.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/tests/browser/blank.html');
  await page.waitForFunction(() => customElements.get('agent-avatar'));
  // The finer one waits until somebody has seen the light one.
  await page.evaluate(() => {
    const { bufferData } = WebGL2RenderingContext.prototype;
    window.sizes = [];
    WebGL2RenderingContext.prototype.bufferData = function (target, data, ...rest) {
      if (target === this.ELEMENT_ARRAY_BUFFER) sizes.push(data.length);
      bufferData.call(this, target, data, ...rest);
    };
    const post = Worker.prototype.postMessage;
    window.held = [];
    Worker.prototype.postMessage = function (order) {
      if (order[1].care.cell < 4) held.push(() => post.call(this, order));
      else post.call(this, order);
    };
  });
  await addAt(page, 320, 'mochi');
  await expect.poll(() => painted(page), { timeout: 15_000 }).toBe(1);
  await expect.poll(() => page.evaluate(() => held.length)).toBe(1);
  const light = await picture(page);
  await page.evaluate(() => held.shift()());
  await expect.poll(() => picture(page), { timeout: 15_000 }).not.toBe(light);
  const sizes = await page.evaluate(() => window.sizes.slice(-2));
  expect(sizes[1]).toBeGreaterThan(sizes[0] * 2);
});

// A page may forbid workers with its security policy, or a browser may not have them.
for (const [why, forbid] of [
  ['there are no workers', () => delete window.Worker],
  [
    'a worker stops at once',
    () => {
      window.Worker = class extends EventTarget {
        constructor() {
          super();
          setTimeout(() => this.onerror(new Event('error', { cancelable: true })), 50);
        }
        postMessage() {}
        terminate() {}
      };
    },
  ],
  [
    'a worker never answers',
    () => {
      window.Worker = class {
        postMessage() {}
        terminate() {}
      };
    },
  ],
])
  test(`where ${why} the page sews, and everybody is there`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await count(page);
    await page.addInitScript(forbid);
    await page.goto('/tests/browser/blank.html');
    await page.waitForFunction(() => customElements.get('agent-avatar'));
    await add(page, 'mochi', 'rolo');
    await expect.poll(() => painted(page), { timeout: 20_000 }).toBe(2);
    // The finer nets, too.
    // A helper that says nothing is waited for three seconds.
    const before = await allSewn(page, 4000);
    await addAt(page, 320, 'mochi');
    await expect.poll(() => page.evaluate(() => nets), { timeout: 20_000 }).toBe(before + 1);
    expect(await allSewn(page)).toBe(before + 1);
    expect(errors).toEqual([]);
  });

test('the stage tells what pictures cost, once', async ({ page }) => {
  await page.goto('/tests/browser/blank.html');
  await page.waitForFunction(() => customElements.get('agent-avatar'));
  await add(page, 'mochi');
  await expect.poll(() => painted(page), { timeout: 15_000 }).toBe(1);
  const [first, second] = await page.evaluate(async () => {
    const stage = await import('/src/plush/stage.js');
    const { seen } = await import('/src/core/loop.js');
    const quiet = async () => {
      while (stage.busy()) await new Promise(requestAnimationFrame);
    };
    // Nobody is on the page any more, so the loop does not ask before this does.
    const job = [...seen][0].picture(0, false);
    document.body.replaceChildren();
    // It may still have a frame or a nap to go, and would ask first.
    await new Promise((done) => setTimeout(done, 200));
    await quiet();
    stage.spent();
    stage.draw([job]);
    await quiet();
    return [stage.spent(), stage.spent()];
  });
  expect(first.pictures).toBe(1);
  expect(first.chip).toBeGreaterThanOrEqual(0);
  expect(second).toBeUndefined();
});
