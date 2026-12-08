// End-to-end check + screenshots of every screen at 390px and 1280px, light and dark, plus offline mode.
// Usage: serve the repo (python3 -m http.server 8090), then: node tools/screens.mjs [baseUrl] [outDir]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import * as L from '../app/logic.js';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }

const BASE = process.argv[2] || 'http://localhost:8090/';
const OUT = process.argv[3] || 'screenshots';
mkdirSync(OUT, { recursive: true });
const DATA = JSON.parse(readFileSync(new URL('../content/lessons.json', import.meta.url)));
const errors = [];
const checks = [];
const ok = (name, cond) => { checks.push([name, !!cond]); if (!cond) console.log('FAIL', name); };

// A believable mid-course state: placed at Day 8, now on Day 19.
function demoState() {
  let s = L.applyPlacement(L.newState(Date.now() - 20 * 864e5), 8, [1, 1, 0, 0]);
  s.settings.kit = 'td1';
  s.refresherDone = true;
  let t = Date.now() - 12 * 864e5;
  const run = (d, out, fb) => { s = L.openLesson(s, d); s = L.finishLesson(s, DATA.lessons[d - 1], out, fb, (t += 864e5)).state; };
  const F = (o = {}) => ({ difficulty: 'right', instructions: 'clear', time: 'enough', ...o });
  for (const d of [8, 9, 10, 11]) run(d, 'passed', F());
  run(12, 'notyet', F({ difficulty: 'hard' })); run(12, 'passed', F());
  run(13, 'passed', F({ difficulty: 'easy' })); run(14, 'passed', F());
  run(15, 'notyet', F()); run(15, 'notyet', F()); run(15, 'notyet', F());
  run(16, 'passed', F()); run(17, 'passed', F()); run(18, 'passed', F({ time: 'more' }));
  s.days[3] = { ...L.dayRec(s, 3), status: 'passed' };
  return s;
}

async function run(theme) {
  const browser = await pw.chromium.launch();
  for (const [w, h, tag] of [[390, 844, 'phone'], [1280, 860, 'desktop']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: 1, acceptDownloads: true });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`${theme}/${tag} pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`${theme}/${tag} console: ${m.text()}`); });
    const shot = async (name) => {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(250);
      const sw = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      ok(`${theme}/${tag}/${name}: no horizontal scroll`, !sw);
      const file = `${OUT}/${tag}-${theme}-${name}.png`;
      // Over a slow network the font wait can stall; retry once before giving up.
      try { await page.screenshot({ path: file, fullPage: true, timeout: 60000 }); }
      catch { await page.waitForTimeout(2000); await page.screenshot({ path: file, fullPage: true, timeout: 60000 }); }
    };
    // Like a person: bring the button to the middle of the screen (clear of the tab bar), then tap it.
    const click = async (sel) => { const l = page.locator(sel).first(); await l.evaluate((el) => el.scrollIntoView({ block: 'center' })); await l.click(); };

    // ---- onboarding through the real UI
    await page.goto(BASE);
    await page.waitForSelector('.display');
    await shot('01-welcome');
    await click('text=Get started');
    await shot('02-kit');
    await click('[data-act=kit][data-v=td1]');
    await page.waitForSelector('.hero');
    ok(`${tag}: everyone starts at Day 1`, (await page.textContent('.hero .eyebrow')).includes('Day 1 of'));
    ok(`${tag}: no quiz left`, await page.locator('[data-act=answer]').count() === 0);
    // experienced player: skip ahead from a lesson
    await page.goto(BASE + '#/lesson/15'); await page.waitForSelector('[data-act=skip-to]');
    await shot('03-skip-ahead');
    page.once('dialog', (d) => d.accept());
    await click('[data-act=skip-to]');
    await page.waitForSelector('text=Setup, grip and safety');
    await shot('05-refresher');
    await click('[data-act=refresher-done]');
    await page.waitForSelector('.hero');
    ok(`${tag}: Day 15 on Today`, (await page.textContent('.hero .eyebrow')).includes('15'));
    ok(`${tag}: days 1-14 skipped`, await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('drum90.progress.v1')); return [...Array(14)].every((_, i) => s.days[i + 1]?.status === 'skipped'); }));
    ok(`${tag}: three tabs (Course, lesson, Guide)`, await page.locator('.tabs .tab').count() === 3);
    ok(`${tag}: lesson tab points at today's lesson`, (await page.getAttribute('.tabs .tab:nth-child(2)', 'href')) === '#/lesson/15');
    await page.goto(BASE + '#/lesson/20'); await page.waitForSelector('.segs');
    ok(`${tag}: Lesson tab highlighted inside a lesson`, (await page.textContent('.tabs .tab.on')).includes('Lesson') && (await page.getAttribute('.tabs .tab.on', 'href')) === '#/lesson/20');
    await page.click('.tabs .tab:nth-child(1)'); await page.waitForSelector('.hero');
    ok(`${tag}: lesson tab keeps the last lesson after going to Course`, (await page.getAttribute('.tabs .tab:nth-child(2)', 'href')) === '#/lesson/20');
    await page.goto(BASE + '#/today'); await page.waitForSelector('.hero');
    await shot('06-today-first');

    // ---- one full lesson: Theory slides -> Practical slides -> check-in pop-up -> result, with a reload in the middle (resume)
    const next = '.slide-nav [data-act=slide][data-d="1"]';
    const nextUntil = async (sel) => { for (let i = 0; i < 15 && !(await page.locator(sel).count()); i++) await page.click(next); };
    await click('[data-act=start]');
    await page.waitForSelector('.slide');
    ok(`${tag}: lesson opens on today's plan`, (await page.textContent('.slide .eyebrow')).includes("Today's plan"));
    ok(`${tag}: lesson progress bar shown`, await page.locator('.lesson-progress').count() === 1);
    await shot('07-lesson-theory');
    await page.click(next);
    ok(`${tag}: a theory section has a heading`, (await page.textContent('.slide .eyebrow')).includes('Theory · 1 of'));
    ok(`${tag}: drawn diagrams hidden for now (Day 15 stick heights)`, await page.locator('.vis.diag').count() === 0);
    await nextUntil('[data-act=reveal]');
    await click('[data-act=reveal]');
    ok(`${tag}: check answer revealed`, await page.locator('.check-q .answer').count() === 1);
    await click('[data-act=to-stage][data-b=play]');
    await page.click(next);
    const countBefore = await page.textContent('.slide-count');
    await page.reload();
    await page.waitForSelector('.segs');
    ok(`${tag}: resumes on the same Practical slide after reload`, (await page.textContent('.seg.on')).includes('Practical') && (await page.textContent('.slide-count')) === countBefore);
    await nextUntil('.play-btn');
    await page.click('[data-act=play]');
    ok(`${tag}: count highlight moves`, await page.waitForSelector('.counts .hit', { timeout: 3000 }).then(() => true, () => false));
    const bpm0 = Number(await page.textContent('.player .bpm b'));
    await page.click('.player [data-act=bpm][data-d="5"]'); await page.click('.player [data-act=bpm][data-d="5"]');
    ok(`${tag}: + raises the tempo by 5 each tap`, Number(await page.textContent('.player .bpm b')) === bpm0 + 10);
    ok(`${tag}: still playing after a tempo change`, await page.locator('.play-btn.on').count() === 1);
    await page.click('.player [data-act=bpm][data-d="-5"]');
    await page.reload(); await page.waitForSelector('.player');
    ok(`${tag}: chosen tempo is remembered`, Number(await page.textContent('.player .bpm b')) === bpm0 + 5);
    await page.click('[data-act=play]');
    await shot('08-lesson-practical');
    await page.click('[data-act=play]');
    await nextUntil('[data-act=block][data-b=feedback]');
    await click('[data-act=block][data-b=feedback]');
    await page.waitForSelector('.modal');
    ok(`${tag}: check-in opens as a pop-up`, await page.locator('.modal [data-act=finish]').count() === 2);
    ok(`${tag}: finish disabled until 3 rows`, await page.locator('[data-act=finish][data-v=passed]').isDisabled());
    await page.check('input[name=difficulty][value=easy]');
    await page.check('input[name=instructions][value=more]');
    await page.check('input[name=time][value=enough]');
    await page.fill('input[name=note]', 'Practical: stroke drills');
    await shot('09-checkin');
    await click('[data-act=finish][data-v=passed]');
    await page.waitForSelector('.result');
    ok(`${tag}: result shows next-day offer`, await page.locator('a.btn:has-text("Start Day 16 now")').count() === 1);
    await shot('10-result');
    await page.goto(BASE + '#/today');
    await page.waitForSelector('.hero');
    ok(`${tag}: Today moved to Day 16, done for today`, (await page.textContent('.hero')).includes('Done for today'));

    // ---- settings: no backup/quiz controls any more
    await page.goto(BASE + '#/settings'); await page.waitForSelector('[data-act=reset]');
    ok(`${tag}: no export/import or quiz in settings`, await page.locator('[data-act=export], [data-act=import], [data-act=redo-quiz]').count() === 0);
    await shot('16-settings');

    // ---- inject a mid-course state for the rest
    await page.evaluate((s) => localStorage.setItem('drum90.progress.v1', JSON.stringify(s)), demoState());
    await page.goto(BASE + '#/today'); await page.reload();
    await page.waitForSelector('.hero');
    await shot('11-today-midcourse');
    await page.goto(BASE + '#/plan'); await page.waitForSelector('.hero');
    ok(`${tag}: search hidden until the magnifying glass is tapped`, await page.locator('#plan-q').count() === 0);
    ok(`${tag}: course screen leads with today's lesson`, (await page.textContent('.hero .eyebrow')).includes('Day 19'));
    ok(`${tag}: lesson tab skips a finished lesson and shows today's`, (await page.getAttribute('.tabs .tab:nth-child(2)', 'href')) === '#/lesson/19');
    ok(`${tag}: plan lists flagged Day 15`, (await page.textContent('.links')).includes('Day 15'));
    ok(`${tag}: plan opens on 3 month cards`, await page.locator('a.monthcard').count() === 3 && await page.locator('details.weekcard').count() === 0);
    await shot('12-plan');
    await page.click('a.monthcard[href="#/plan/1"]');
    await page.waitForSelector('details.weekcard');
    ok(`${tag}: month view has a progress bar (11/28)`, (await page.getAttribute('.month-bar', 'aria-valuenow')) === '11');
    ok(`${tag}: no update bar on a normal visit`, await page.locator('#update:not([hidden])').count() === 0);
    ok(`${tag}: month 1 shows its 4 weeks, current week open`, await page.locator('details.weekcard').count() === 4 && await page.locator('details.weekcard[open]').count() === 1);
    await shot('12a-plan-month');
    await page.goBack(); await page.waitForSelector('a.monthcard');
    ok(`${tag}: back returns to the month cards`, await page.locator('a.monthcard').count() === 3);
    await page.goto(BASE + '#/plan/3'); await page.waitForSelector('details.weekcard');
    ok(`${tag}: month 3 shows weeks 9-13`, await page.locator('details.weekcard').count() === 5);
    await page.goto(BASE + '#/plan'); await page.waitForSelector('.hero');
    await page.click('[data-act=search-toggle]');
    ok(`${tag}: magnifying glass opens search with the cursor in it`, await page.evaluate(() => document.activeElement && document.activeElement.id === 'plan-q'));
    await page.fill('#plan-q', 'paradiddle');
    await page.waitForSelector('.results');
    ok(`${tag}: search finds Day 26 first`, (await page.locator('#plan-body .dayrow').first().textContent()).includes('Day 26'));
    await shot('12b-plan-search');
    await page.fill('#plan-q', '');
    ok(`${tag}: clearing search brings the months back`, await page.locator('a.monthcard').count() === 3);
    await page.click('.search [data-act=search-toggle]');
    ok(`${tag}: × closes the search box`, await page.locator('#plan-q').count() === 0);
    await page.goto(BASE + '#/guide'); await page.waitForSelector('.menu');
    await shot('13-guide');
    for (const id of ['read', 'count', 'sticking', 'rhythms', 'rules', 'day', 'sources']) {
      await page.goto(BASE + '#/guide/' + id); await page.waitForSelector('.h1');
      await page.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }); })));
      await shot('14-guide-' + id);
    }
    ok(`${tag}: 10 rhythms playable, each with Play along`, (await page.goto(BASE + '#/guide/rhythms'), await page.waitForSelector('.play-btn'), await page.locator('button.play-btn[data-act=play]').count()) === 10 && (await page.locator('.along-btn').count()) === 10);
    await page.goto(BASE + '#/lesson/86'); await page.waitForSelector('.weak');
    ok(`${tag}: Day 86 lists weak spots`, (await page.textContent('.weak')).includes('Day 15'));
    await shot('15-day86-weak');
    // a skipped day opens fine
    await page.goto(BASE + '#/lesson/2'); await page.waitForSelector('.slide');
    ok(`${tag}: skipped Day 2 opens`, (await page.textContent('.slide .h1')).includes('Holding the sticks'));
    // non-TD-1 kit gets general steps
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('drum90.progress.v1')); s.settings.kit = 'acoustic'; localStorage.setItem('drum90.progress.v1', JSON.stringify(s)); });
    await page.goto(BASE + '#/lesson/3'); await page.reload(); await page.waitForSelector('.slide');
    await click('.segs [data-act=block][data-b=play]');
    await nextUntil('text=Timing check');
    ok(`${tag}: acoustic kit has no Coach steps on Day 3`, (await page.textContent('.slide')).includes('record yourself') && !(await page.textContent('.slide')).includes('Coach'));

    // ---- offline: service worker serves everything
    if (tag === 'phone') {
      await page.goto(BASE + '#/today');
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.reload(); await page.waitForSelector('.hero');
      await ctx.setOffline(true);
      await page.reload(); await page.waitForSelector('.hero');
      await shot('17-offline-today');
      await page.goto(BASE + '#/lesson/24'); await page.waitForSelector('.slide');
      await click('.segs [data-act=block][data-b=play]');
      await nextUntil('.vis img');
      await page.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = 'eager'; return i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }); })));
      const broken = await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).length);
      ok(`${theme}: offline lesson images load`, broken === 0);
      await shot('18-offline-lesson');
      await ctx.setOffline(false);
    }
    await ctx.close();
  }
  await browser.close();
}

await run('light');
await run('dark');
const failed = checks.filter(([, c]) => !c);
console.log(`checks: ${checks.length - failed.length}/${checks.length} passed`);
for (const [n] of failed) console.log('  FAILED:', n);
console.log(errors.length ? 'ERRORS:\n' + [...new Set(errors)].join('\n') : 'no page errors');
process.exit(failed.length || errors.length ? 1 : 0);
