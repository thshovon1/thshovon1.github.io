// Run against a local copy of the static site. See AGENTS.md for setup.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const site = 'http://127.0.0.1:4173/';
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const errors = [];

async function open(options) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(10000);
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
  });
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) errors.push(message.text());
  });
  await page.goto(site);
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const checkWidth = async (page) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert(overflow <= 0, 'Horizontal overflow at ' + page.viewportSize().width + 'px');
};
const theme = (page) => page.evaluate(() => document.documentElement.dataset.theme);

/* Layout in both themes, from a small phone to 4K. */
async function layout(width, height, colorScheme) {
  const page = await open({ viewport: { width, height }, colorScheme, reducedMotion: 'reduce' });
  await page.locator('.hero.is-painted').waitFor();
  await checkWidth(page);
  assert.equal(await theme(page), colorScheme, 'System theme was ignored');
  const nav = await page.locator('#nav').boundingBox();
  const heading = await page.locator('#headline').boundingBox();
  assert(heading.y >= nav.y + nav.height, 'Navigation overlaps headline at ' + width);
  const text = await page.locator('.hero__text').boundingBox();
  assert(text.y + text.height <= height || height < 700, 'Hero text is cut off at ' + width);
  await page.screenshot({ path: `screenshots/home-${width}-${colorScheme}.png` });
  await page.close();
}

async function menu() {
  const page = await open({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  await page.locator('#burger').click();
  await page.locator('#navLinks a').first().focus();
  assert(await page.locator('#navLinks a:focus').count(), 'Mobile menu cannot take focus');
  await page.keyboard.press('Escape');
  assert(await page.locator('#navLinks').isHidden(), 'Menu did not close');
  assert(await page.locator('#burger:focus').count(), 'Escape did not return focus');
  await page.locator('#burger').click();
  await page.locator('#navLinks a[href="#papers"]').click();
  assert(await page.locator('#navLinks').isHidden(), 'Menu stayed open after a choice');
  await page.close();
}

async function themes() {
  const page = await open({ viewport: { width: 1280, height: 800 }, colorScheme: 'light', reducedMotion: 'reduce' });
  await page.locator('#theme').click();
  assert.equal(await theme(page), 'dark', 'Theme button did nothing');
  await page.reload();
  assert.equal(await theme(page), 'dark', 'Theme choice was forgotten');
  await page.locator('#theme').click();
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
  await page.close();
}

/* The patch follows the mouse, and a repaint midway must not break or strand it. */
async function patch() {
  const page = await open({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' });
  await page.locator('.hero.is-painted').waitFor();
  const position = () => page.locator('.patch').evaluate((element) => element.style.transform);
  const home = await position();
  await page.mouse.move(1100, 200, { steps: 4 });
  await page.waitForFunction((start) => document.querySelector('.patch').style.transform !== start, home);
  await page.locator('#theme').evaluate((button) => button.click());
  await page.mouse.move(300, 300, { steps: 4 });
  await page.waitForFunction((start) => document.querySelector('.patch').style.transform === start, home);
  await page.close();
}

async function story(width, height) {
  const page = await open({ viewport: { width, height }, reducedMotion: 'reduce' });
  for (const number of [1, 2, 3, 4, 5, 2]) {
    await page.locator(`.step[data-step="${number}"]`).evaluate((step) => {
      const rect = step.getBoundingClientRect();
      scrollTo({ top: rect.top + scrollY + rect.height / 2 - innerHeight * 0.63, behavior: 'instant' });
    });
    await page.locator(`#stage[data-step="${number}"]`).waitFor();
  }
  assert.equal(await page.locator('.dot--ring:visible').evaluateAll((dots) =>
    dots.filter((dot) => dot.style.opacity !== '0').length), 47, 'The diagram should show 47 missed patients');
  await page.locator('#stage').screenshot({ path: `screenshots/story-${width}.png` });
  await page.close();
}

async function papersAndContact() {
  const page = await open({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  for (const filter of await page.locator('[data-filter]').all()) {
    await filter.click();
    const value = await filter.getAttribute('data-filter');
    assert.equal(await filter.getAttribute('aria-pressed'), 'true');
    const correct = await page.locator('article.paper').evaluateAll((cards, selected) =>
      cards.every((card) => (card.getClientRects().length > 0) ===
        (selected === 'all' || card.dataset.status === selected)), value);
    assert(correct, 'Incorrect papers for filter ' + value);
    await checkWidth(page);
  }
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Download CV' }).click(),
  ]);
  assert.equal(await download.failure(), null);
  assert.match(download.suggestedFilename(), /\.pdf$/i);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await page.locator('#contact').screenshot({ path: 'screenshots/contact-mobile.png' });
  await page.close();
}

async function withoutScripts() {
  const page = await open({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  assert(await page.locator('#navLinks a').first().isVisible(), 'Navigation needs JavaScript');
  assert(await page.locator('#stage').isHidden(), 'An empty diagram shows without JavaScript');
  await checkWidth(page);
  await page.close();
}

try {
  await Promise.all([
    layout(320, 568, 'light'), layout(375, 812, 'dark'), layout(768, 1024, 'light'),
    layout(1280, 800, 'dark'), layout(1920, 1080, 'light'), layout(3840, 2160, 'light'),
    menu(), themes(), patch(), story(390, 844), story(1280, 800), papersAndContact(), withoutScripts(),
  ]);
  assert.deepEqual(errors, [], 'Browser errors: ' + errors.join(', '));
  console.log('Chrome checks passed for layout, themes, reduced motion, menu, story, papers, CV and no-JavaScript.');
} finally {
  await browser.close();
}
