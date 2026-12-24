import { expect, test } from '@playwright/test';

test('docs page is healthy', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/docs/');
  await expect(page.locator('.card')).toHaveCount(
    await page.evaluate(async () => (await import('/src/index.js')).VARIANTS.length),
  );

  const audit = await page.evaluate(() => {
    const ids = new Set([...document.querySelectorAll('[id]')].map((e) => e.id));
    return {
      brokenAnchors: [...document.querySelectorAll('a[href^="#"]')]
        .map((a) => a.getAttribute('href').slice(1))
        .filter((h) => !ids.has(h)),
      duplicateIds: [...document.querySelectorAll('[id]')].map((e) => e.id).filter((x, i, all) => all.indexOf(x) !== i),
      unlabeledButtons: [...document.querySelectorAll('button')].filter(
        (b) => !(b.textContent.trim() || b.getAttribute('aria-label')),
      ).length,
      unhighlightedCode: [...document.querySelectorAll('pre code')].filter((c) => !c.querySelector('[class^="tk-"]'))
        .length,
    };
  });
  expect(audit).toEqual({ brokenAnchors: [], duplicateIds: [], unlabeledButtons: 0, unhighlightedCode: 0 });

  const code = page.locator('#pg-code');
  await page.locator('#pg-variant [data-v="chomp"]').click();
  await expect(code).toHaveText('<agent-avatar variant="chomp" state="working" size="240"></agent-avatar>');
  await page.locator('#pg-color [data-v="honey"]').click();
  await expect(code).toContainText('color="honey"');

  // The colours: pick who wears them, and take one to the playground.
  await page.locator('#dress [data-v="teddy"]').click();
  await page.locator('#dressed [data-color="grape"]').click();
  await expect(code).toHaveText(
    '<agent-avatar variant="teddy" state="working" color="grape" size="240"></agent-avatar>',
  );
  await expect(page.locator('#pg-color [data-v="grape"]')).toHaveAttribute('aria-pressed', 'true');

  await page.locator('#filter').fill('smo');
  await expect(page.locator('#nav-gallery .sub:not([hidden])')).toHaveText(['Smokey']);
  expect(errors).toEqual([]);
});

test('docs page fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/docs/');
  await expect(page.locator('#pg-code')).not.toBeEmpty();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('only what is on screen is drawn', async ({ page }) => {
  // A machine without a graphics chip draws in software: the time for both waits, not one.
  test.setTimeout(100_000);
  await page.goto('/docs/');
  const drawn = (selector) =>
    page.evaluate((selector) => {
      const all = [...document.querySelectorAll(selector)].map((a) => a.shadowRoot.firstElementChild);
      return all.filter((root) => root.hasAttribute('data-drawn')).length;
    }, selector);
  await expect.poll(() => drawn('#shelf agent-avatar'), { timeout: 45_000 }).toBeGreaterThan(0);
  expect(await drawn('#set-edgy agent-avatar')).toBe(0);
  await page.locator('#chomp').scrollIntoViewIfNeeded();
  await expect.poll(() => drawn('#chomp agent-avatar'), { timeout: 45_000 }).toBe(7);
});
