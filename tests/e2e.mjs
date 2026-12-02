// Browser walk-through of the whole tool. Needs Playwright (not installed by
// this project): run `npm run test:e2e` on a machine that has it.
//
// Starts its own preview server, then checks the checklist, the tally, the
// daily reset, the celebrations and the deadline, with the
// browser's clock set to chosen days of the push.

import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

function loadPlaywright() {
  const places = [import.meta.url, '/usr/lib/node_modules/', '/usr/local/lib/node_modules/'];
  for (const place of places) {
    try { return createRequire(place)('playwright'); } catch { /* try the next place */ }
  }
  throw new Error('Playwright is not installed. Install it, then run this again.');
}
const { chromium } = loadPlaywright();

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8000 + Math.floor(Math.random() * 1000);
const BASE = `http://localhost:${PORT}/`;

const server = spawn(process.execPath, [path.join(ROOT, 'scripts', 'serve.mjs')], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 800));

const browser = await chromium.launch();
let failed = false;
const step = async (name, fn) => {
  try {
    await fn();
    console.log(`ok    ${name}`);
  } catch (err) {
    failed = true;
    console.log(`FAIL  ${name}\n      ${err.message.split('\n').slice(0, 6).join('\n      ')}`);
  }
};

/** A fresh browser with its clock set to a moment in the push. */
async function open(when, { url = BASE, viewport = { width: 1280, height: 900 }, record, prefs, timezoneId = 'America/Chicago' } = {}) {
  const ctx = await browser.newContext({ viewport, timezoneId });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // The brand font files are not in the repository, so their 404s are expected.
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && errors.push(m.text()));
  await page.clock.install({ time: new Date(when) });
  if (record || prefs) {
    await page.addInitScript(([r, p]) => {
      if (r && !localStorage.getItem('asapPush.record')) localStorage.setItem('asapPush.record', JSON.stringify(r));
      if (p && !localStorage.getItem('asapPush.prefs')) localStorage.setItem('asapPush.prefs', JSON.stringify(p));
    }, [record, prefs]);
  }
  await page.goto(url);
  await page.waitForSelector('.action');
  return { ctx, page, errors };
}
const text = (page, selector) => page.textContent(selector).then((t) => t.replace(/\s+/g, ' ').trim());
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('asapPush.record')));

try {
  // ---------------------------------------------------------- first visit
  // Wednesday, December 2, 10:15 a.m. in Chicago.
  const { ctx, page, errors } = await open('2026-12-02T10:15:00-06:00');

  await step('the page opens on day 1 with the countdown running', async () => {
    assert.equal(await text(page, '#day-label'), 'Day 1 of 10');
    assert.equal(await text(page, '#today-date'), 'Wednesday, December 2');
    assert.equal(await text(page, '[data-clock="days"]'), '9');
    assert.equal(await text(page, '[data-clock="hours"]'), '12');
    // The page's clock keeps moving, so a second or two has already gone by.
    assert.equal(await text(page, '[data-clock="minutes"]'), '44');
    const before = await text(page, '[data-clock="seconds"]');
    await page.clock.runFor(3000);
    assert.notEqual(await text(page, '[data-clock="seconds"]'), before);
    assert.match(await text(page, '#clock-words'), /^9 days, 12 hours and 44 minutes left\.$/);
  });

  await step('today starts at 0 of 7 with the call action open', async () => {
    assert.match(await text(page, '#meter'), /0 of 7 done today/);
    assert.equal(await page.getAttribute('[data-toggle="call"]', 'aria-expanded'), 'true');
    assert.equal(await page.getAttribute('[data-toggle="letter"]', 'aria-expanded'), 'false');
    assert.equal(await page.locator('.action').count(), 5);
    assert.equal(await text(page, '#impact-num'), '0');
  });

  await step('the action links go where the settings say', async () => {
    assert.equal(await page.getAttribute('#action-call a.alz-btn--primary', 'href'), 'https://alz-action.quorum.us/CallASAP/');
    await page.click('[data-toggle="letter"]');
    assert.equal(await page.getAttribute('#action-letter a.alz-btn--primary', 'href'), 'https://alzimpact.org/ASAP_Act');
    await page.click('[data-toggle="social"]');
    assert.equal(await page.getAttribute('#action-social a.alz-btn--primary', 'href'), 'https://alzadvocacy.github.io/ASAPsocials/');
    await page.click('[data-toggle="letter"]');
    await page.click('[data-toggle="social"]');
  });

  await step('the call action sends advocates to the call page and nothing else', async () => {
    assert.match(await text(page, '.calls'), /Your representative.*Your first senator.*Your second senator/);
    assert.equal(await page.locator('#action-call a[href^="tel:"]').count(), 0, 'no office numbers');
    assert.equal(await page.locator('#action-call input, #action-call textarea').count(), 0, 'nothing to type');
    assert.equal(await page.locator('#action-call a[target="_blank"]').count(), 1, 'one way out: the call page');
  });

  await step('checking off a call counts it, celebrates and can be undone', async () => {
    await page.click('[data-done="call-rep"]');
    assert.match(await text(page, '#meter'), /1 of 7 done today/);
    assert.equal(await text(page, '#impact-num'), '1');
    assert.match(await text(page, '#toast'), /New badge: First Step\./);
    assert.ok(await page.locator('.confetti__bit').count() > 0);
    assert.match(await text(page, '.badge.is-earned'), /First Step/);
    assert.equal((await saved(page)).days['2026-12-02'].done['call-rep'] > 0, true);
    await page.click('[data-undo="call-rep"]');
    assert.match(await text(page, '#meter'), /0 of 7 done today/);
    assert.equal(await text(page, '#impact-num'), '0');
    assert.deepEqual((await saved(page)).days, {});
    await page.click('[data-done="call-rep"]');
    await page.click('[data-done="call-sen1"]');
    assert.match(await text(page, '#toast'), /1 more call to go\./);
  });

  await step('finishing the calls folds the action up and opens the next one', async () => {
    await page.click('[data-done="call-sen2"]');
    assert.equal(await page.getAttribute('[data-toggle="call"]', 'aria-expanded'), 'false');
    assert.equal(await page.getAttribute('[data-toggle="letter"]', 'aria-expanded'), 'true');
    assert.ok(await page.locator('#action-call.is-done').count());
    assert.match(await text(page, '#toast'), /Next: Send a Letter/);
  });

  await step('the invitation carries this page\'s address', async () => {
    await page.click('[data-done="letter"]');
    await page.click('[data-done="social"]');
    assert.equal(await page.getAttribute('[data-toggle="share"]', 'aria-expanded'), 'true');
    const message = await text(page, '#share-box .script__lines');
    assert.ok(message.includes(BASE));
    assert.ok(message.includes('[Add a line about why this matters to you.]'));
    assert.match(await page.getAttribute('#share-box a.alz-btn--primary', 'href'), /^sms:\?&body=Hi%20/);
    await page.click('[data-share-tab="email"]');
    assert.match(await page.getAttribute('#share-box a.alz-btn--primary', 'href'), /^mailto:\?subject=A%20few%20minutes/);
    await page.click('[data-copy="share"]');
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^A few minutes a day for families/);
  });

  await step('checking off everything earns a Perfect Day', async () => {
    await page.click('[data-done="share"]');
    assert.match(await text(page, '#action-bonus'), /Extra Credit.*Add a Daily Reminder/);
    await page.click('[data-done="bonus"]');
    await page.waitForSelector('#done-dialog[open]');
    assert.match(await text(page, '#done-dialog'), /You Finished Today.s Checklist!/);
    assert.match(await text(page, '#done-dialog'), /7 actions taken so far/);
    assert.match(await text(page, '#done-dialog'), /New badge: Perfect Day/);
    assert.equal((await saved(page)).days['2026-12-02'].perfect, true);
    assert.match(await text(page, '#meter'), /7 of 7 done today/);
  });

  await step('the impact card can be opened and saved', async () => {
    await page.click('#done-dialog [data-open-card]');
    await page.waitForSelector('#card-preview img');
    assert.match(await page.getAttribute('#card-preview img', 'alt'), /I.ve taken 7 actions/);
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-card="save"]')]);
    assert.equal(file.suggestedFilename(), 'asap-act-impact.png');
    await page.click('#card-dialog [data-close-dialog]');
  });

  await step('the reminder downloads a calendar file that repeats through December 11', async () => {
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('[data-remind="ics"]')]);
    assert.equal(file.suggestedFilename(), 'asap-act-daily-reminder.ics');
    const body = await (await import('node:fs/promises')).readFile(await file.path(), 'utf8');
    // 10:15 a.m. has passed the 9:00 a.m. reminder, so it starts tomorrow.
    assert.match(body, /DTSTART:20261203T090000/);
    assert.match(body, /RRULE:FREQ=DAILY;UNTIL=20261211T235900/);
  });

  await step('at midnight the checklist starts fresh and the tally stays', async () => {
    await page.clock.fastForward(14 * 60 * 60 * 1000); // past midnight, into December 3
    await page.clock.runFor(1500);
    assert.equal(await text(page, '#today-date'), 'Thursday, December 3');
    assert.equal(await text(page, '#day-label'), 'Day 2 of 10');
    assert.match(await text(page, '#meter'), /0 of 7 done today/);
    assert.equal(await text(page, '#impact-num'), '7');
    assert.match(await text(page, '.nudge'), /Yesterday you took 7 actions\. You.re on a 1-day streak\. Take 1 action today to keep it going\./);
    assert.match(await text(page, '#about'), /House Ways and Means Committee approved the ASAP Act by a vote of 40 to 0/);
    assert.equal(await page.getAttribute('[data-toggle="call"]', 'aria-expanded'), 'true');
    await page.click('[data-done="call-rep"]');
    assert.equal(await text(page, '#impact-num'), '8');
    assert.equal(Object.keys((await saved(page)).days).length, 2);
  });

  await step('no errors on the page', async () => assert.deepEqual(errors, []));
  await ctx.close();

  // ------------------------------------------------- other kinds of visit
  await step('an advocate in D.C. or a territory can switch to 1 call', async () => {
    const { ctx: c, page: p } = await open('2026-12-08T11:00:00-05:00', { timezoneId: 'America/New_York' });
    assert.match(await text(p, '#meter'), /0 of 7 done today/);
    await p.click('[data-one-call]');
    assert.match(await text(p, '#meter'), /0 of 5 done today/);
    assert.equal(await p.locator('.callrow').count(), 1);
    assert.equal((await p.evaluate(() => JSON.parse(localStorage.getItem('asapPush.prefs')))).oneCall, true);
    for (const id of ['call-rep', 'letter', 'social', 'share', 'bonus']) await p.click(`[data-done="${id}"]`);
    await p.waitForSelector('#done-dialog[open]');
    assert.match(await text(p, '#done-dialog'), /New badge: .*Perfect Day/);
    await p.click('#done-dialog button:has-text("Close")');
    // Switching back to 3 calls means the day is no longer complete.
    await p.click('[data-toggle="call"]');
    await p.click('[data-one-call]');
    assert.match(await text(p, '#meter'), /5 of 7 done today/);
    assert.equal((await saved(p)).days['2026-12-08'].perfect, false);
    await c.close();
  });

  await step('a returning advocate sees their tally, streak and badges', async () => {
    const t = 1;
    const record = { v: 1, days: {
      '2026-12-02': { done: { 'call-rep': t, letter: t, social: t }, perfect: false },
      '2026-12-03': { done: { letter: t, share: t }, perfect: false },
      '2026-12-04': { done: { letter: t }, perfect: false },
    } };
    const { ctx: c, page: p } = await open('2026-12-04T19:00:00-05:00', { record, viewport: { width: 390, height: 844 }, timezoneId: 'America/New_York' });
    assert.equal(await text(p, '#impact-num'), '6');
    assert.match(await text(p, '.impact__streak'), /3 days in a row\./);
    assert.match(await text(p, '.tallybar'), /6 actions taken so far.*3-day streak/);
    assert.equal(await p.locator('.day.is-done').count(), 3);
    const earned = await p.locator('.badge.is-earned strong').allTextContents();
    assert.deepEqual(earned, ['First Step', 'Triple Play', '3 Days Running']);
    assert.match(await text(p, '#meter'), /1 of 7 done today/);
    assert.equal(await p.getAttribute('[data-toggle="call"]', 'aria-expanded'), 'true');
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 0, `the page is ${overflow}px wider than a phone screen`);
    await c.close();
  });

  await step('the last day says so, and the clock stops at the deadline', async () => {
    const { ctx: c, page: p } = await open('2026-12-11T23:59:50-05:00', { timezoneId: 'America/New_York' });
    assert.equal(await text(p, '#day-label'), 'Day 10 of 10');
    assert.match(await text(p, '#hero-status'), /^Today is the last day\./);
    assert.equal(await text(p, '[data-clock="days"]'), '0');
    const seconds = Number(await text(p, '[data-clock="seconds"]'));
    assert.ok(seconds > 3 && seconds <= 10, `${seconds} seconds left`);
    await p.clock.fastForward(12000);
    await p.clock.runFor(1500);
    assert.match(await text(p, '#clock'), /Thank You for Every Call, Letter \+ Post/);
    assert.equal(await p.locator('#today').isHidden(), true);
    assert.equal(await p.locator('#reminder').isHidden(), true);
    assert.equal(await p.locator('#impact').isVisible(), true);
    await c.close();
  });

  await step('a preview link shows another day without saving anything', async () => {
    const { ctx: c, page: p } = await open('2026-12-02T10:00:00-05:00', { url: `${BASE}?preview=2026-12-09` });
    assert.match(await text(p, '#today-date'), /^Preview of Wednesday, December 9\./);
    assert.match(await text(p, '#about'), /Alzheimer.s deserves that same moment\./);
    assert.match(await text(p, '#action-bonus'), /Ask Someone in Another State/);
    await p.click('[data-done="call-rep"]');
    assert.equal(await text(p, '#impact-num'), '1');
    assert.equal(await p.evaluate(() => localStorage.getItem('asapPush.record')), null);
    await c.close();
  });

  await step('saved data that has been damaged does not break the page', async () => {
    const { ctx: c, page: p, errors: errs } = await open('2026-12-06T10:00:00-05:00', {
      record: { days: { '2026-12-05': { done: { letter: 'x', '"><img src=x onerror=alert(1)>': 5 } }, junk: 4 } },
      prefs: { oneCall: '<script>', remindAt: 'nope' },
    });
    assert.equal(await text(p, '#impact-num'), '0');
    assert.match(await text(p, '#meter'), /0 of 7 done today/);
    assert.deepEqual(errs, []);
    await c.close();
  });
} finally {
  await browser.close();
  server.kill();
}

if (failed) {
  console.log('\nSome checks failed.');
  process.exit(1);
}
console.log('\nAll checks passed.');
