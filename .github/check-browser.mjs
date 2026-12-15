// Run against a local copy of the static site. See AGENTS.md for setup.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const site = 'http://127.0.0.1:4173/';
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  page.setDefaultTimeout(10000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  const checkWidth = async () => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert(overflow <= 1, 'Horizontal overflow at ' + page.viewportSize().width + 'px');
  };
  const capture = (name) => page.screenshot({ path: 'screenshots/' + name + '.png' });

  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.goto(site);
    await page.evaluate(() => document.fonts.ready);
    await page.locator('#sunrise').evaluate((img) => img.decode());
    await checkWidth();
    const nav = await page.locator('#nav').boundingBox();
    const heading = await page.locator('#headline').boundingBox();
    assert(heading.y >= nav.y + nav.height, 'Navigation overlaps headline at ' + width);
    assert(await page.locator('body.paused').count(), 'Reduced motion was ignored');
    await capture('home-' + width);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('#burger').click();
  await page.keyboard.press('Tab');
  assert(await page.locator('#navLinks a:focus').count(), 'Mobile menu skipped during tabbing');
  await page.keyboard.press('Escape');
  assert(await page.locator('#navLinks').isHidden(), 'Menu did not close');
  assert(await page.locator('#burger:focus').count(), 'Escape did not return focus');

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Download CV' }).click(),
  ]);
  assert.equal(await download.failure(), null);
  assert.match(download.suggestedFilename(), /\.pdf$/i);

  await page.locator('.btn--primary').click();
  await page.locator('.comparison button').first().click();
  assert.equal(await page.locator('#baseTxt').textContent(), 'Tumor found');
  await page.locator('.comparison [data-missing]').click();
  assert.equal(await page.locator('#baseTxt').textContent(), 'No tumor found');

  for (const filter of await page.locator('[data-filter]').all()) {
    await filter.click();
    const value = await filter.getAttribute('data-filter');
    assert.equal(await filter.getAttribute('aria-pressed'), 'true');
    const correct = await page.locator('article.card').evaluateAll((cards, selected) =>
      cards.every((card) => (card.getClientRects().length > 0) ===
        (selected === 'all' || card.dataset.status === selected)), value);
    assert(correct, 'Incorrect papers for filter ' + value);
    await checkWidth();
  }

  await page.locator('#contact').scrollIntoViewIfNeeded();
  await page.locator('.night').evaluate((img) => img.decode());
  await capture('contact-mobile');
  assert.deepEqual(errors, [], 'Browser errors: ' + errors.join(', '));
  console.log('Chrome checks passed for layout, reduced motion, keyboard menu, CV, MRI and paper filters.');
} finally {
  await browser.close();
}
