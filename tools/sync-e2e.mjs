// End-to-end test of sign-in + cross-device sync against a FAKE Supabase (no real accounts touched).
// Two browser contexts play two devices. Usage: serve the repo, then
//   node tools/sync-e2e.mjs [baseUrl] [outDir]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }

const BASE = process.argv[2] || 'http://localhost:8090/';
const OUT = process.argv[3] || 'screenshots';
mkdirSync(OUT, { recursive: true });
const MOCK = 'https://mock-project.supabase.test';
const USER = { id: '11111111-2222-3333-4444-555555555555', email: 'drummer@example.com' };
const CODE = '123456';

// ---------- fake Supabase: auth + one progress row per user
const db = { row: null, otpSent: 0, deleted: false };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jwt = () => `${b64({ alg: 'HS256' })}.${b64({ sub: USER.id, email: USER.email, exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`;
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const json = (route, status, body) => route.fulfill({ status, headers: { ...CORS, 'content-type': 'application/json' }, body: body === undefined ? '' : JSON.stringify(body) });

async function fake(route) {
  const req = route.request();
  const url = new URL(req.url());
  const p = url.pathname, m = req.method();
  if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
  const authed = /^Bearer .+\..+\..+/.test(req.headers()['authorization'] || '');
  const body = req.postData() ? JSON.parse(req.postData()) : null;
  if (p === '/auth/v1/authorize') {
    const to = url.searchParams.get('redirect_to');
    return route.fulfill({ status: 302, headers: { location: `${to}#access_token=${jwt()}&refresh_token=r1&expires_in=3600&token_type=bearer` } });
  }
  if (p === '/auth/v1/otp') { db.otpSent++; return json(route, 200, {}); }
  if (p === '/auth/v1/verify') {
    if (body.token !== CODE) return json(route, 403, { msg: 'Token has expired or is invalid' });
    return json(route, 200, { access_token: jwt(), refresh_token: 'r1', expires_in: 3600, user: USER });
  }
  if (p === '/auth/v1/user') return authed ? json(route, 200, USER) : json(route, 401, { msg: 'no' });
  if (p === '/auth/v1/logout') return json(route, 204);
  if (p === '/auth/v1/token') return json(route, 200, { access_token: jwt(), refresh_token: 'r2', expires_in: 3600, user: USER });
  if (!authed) return json(route, 401, { message: 'JWT required' });
  if (p === '/rest/v1/progress' && m === 'GET') return json(route, 200, db.row ? [db.row] : []);
  if (p === '/rest/v1/progress' && m === 'POST') { db.row = { state: body.state, updated_at: new Date().toISOString() }; return json(route, 201); }
  if (p === '/rest/v1/rpc/delete_my_account') { db.row = null; db.deleted = true; return json(route, 204); }
  return json(route, 404, { message: 'unknown ' + p });
}

const checks = [], errors = [];
const ok = (name, cond) => { checks.push([name, !!cond]); if (!cond) console.log('FAIL', name); };

async function device(browser, name, theme = 'light') {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: theme, serviceWorkers: 'block' });
  await ctx.route('**/app/config.js', (r) => r.fulfill({ status: 200, headers: { 'content-type': 'text/javascript' }, body: `export const SUPABASE_URL='${MOCK}';export const SUPABASE_KEY='sb_publishable_test';export const EMAIL_MODE='code';` }));
  await ctx.route(MOCK + '/**', fake);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name} pageerror: ${e.message}`));
  page.on('console', (msg) => { if (msg.type() === 'error' && !/Failed to load resource/.test(msg.text())) errors.push(`${name} console: ${msg.text()}`); });
  page.shot = async (n) => { await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/sync-${theme}-${n}.png`, fullPage: true, timeout: 60000 }); };
  return { ctx, page };
}

async function finishLesson(page, day) {
  await page.goto(BASE + '#/lesson/' + day);
  await page.waitForSelector('.segs');
  await page.click('[data-act=block][data-b=feedback]');
  await page.check('input[name=difficulty][value=right]');
  await page.check('input[name=instructions][value=clear]');
  await page.check('input[name=time][value=enough]');
  await page.click('[data-act=finish][data-v=passed]');
  await page.waitForSelector('.result');
}

for (const theme of ['light', 'dark']) {
  db.row = null; db.deleted = false; db.otpSent = 0;
  const browser = await pw.chromium.launch();

  // ---- Phone: set up, do a lesson, then sign in with Google -> progress goes up
  const A = await device(browser, `phone/${theme}`, theme);
  await A.page.goto(BASE);
  await A.page.waitForSelector('.display');
  ok(`${theme}: welcome offers sign-in`, await A.page.locator('a[href="#/signin"]').count() === 1);
  await A.page.click('text=Get started');
  await A.page.click('[data-act=kit][data-v=td1]');
  for (const v of ['1', '2', '1', '0']) await A.page.click(`[data-act=answer][data-v="${v}"]`);
  await A.page.click('[data-act=place][data-v="15"]');
  await A.page.click('[data-act=refresher-done]');
  await finishLesson(A.page, 15);
  await A.page.goto(BASE + '#/settings');
  await A.page.waitForSelector('.signin');
  await A.page.shot('01-settings-signed-out');
  await A.page.click('[data-act=google]');
  await A.page.waitForSelector('.hero');
  await A.page.waitForTimeout(800);
  ok(`${theme}: Google sign-in returns to the app on Today`, (await A.page.textContent('.hero .eyebrow')).includes('16'));
  ok(`${theme}: URL cleaned after Google redirect`, !A.page.url().includes('access_token'));
  ok(`${theme}: progress uploaded after sign-in`, db.row && db.row.state.days['15'].status === 'passed');
  await A.page.goto(BASE + '#/settings');
  await A.page.waitForSelector('[data-act=sync-now]');
  ok(`${theme}: settings shows signed-in email`, (await A.page.textContent('main')).includes(USER.email));
  await A.page.shot('02-settings-signed-in');

  // ---- Laptop: brand new, sign in with an email code -> picks up Day 16
  const B = await device(browser, `laptop/${theme}`, theme);
  await B.page.goto(BASE);
  await B.page.waitForSelector('.display');
  await B.page.click('a[href="#/signin"]');
  await B.page.waitForSelector('.signin');
  await B.page.click('.code-signin summary');
  await B.page.fill('#auth-email', 'not-an-email');
  await B.page.click('[data-act=send-code]');
  ok(`${theme}: bad email rejected`, (await B.page.textContent('.error')).includes('valid email'));
  await B.page.fill('#auth-email', USER.email);
  await B.page.click('[data-act=send-code]');
  await B.page.waitForSelector('#auth-code');
  ok(`${theme}: code was requested`, db.otpSent === 1);
  await B.page.shot('03-signin-code');
  await B.page.fill('#auth-code', '000000');
  await B.page.click('[data-act=verify-code]');
  await B.page.waitForSelector('.error');
  ok(`${theme}: wrong code gives a plain message`, (await B.page.textContent('.error')).includes('wrong or has expired'));
  await B.page.fill('#auth-code', CODE);
  await B.page.click('[data-act=verify-code]');
  await B.page.waitForSelector('.hero');
  ok(`${theme}: new device picks up progress (Today = Day 16)`, (await B.page.textContent('.hero .eyebrow')).includes('16'));
  ok(`${theme}: new device has Day 15 passed`, await B.page.locator('.pad.passed', { hasText: '15' }).count() === 1);
  await B.page.shot('04-laptop-after-signin');

  // ---- Laptop passes Day 16 -> phone sees it after "Sync now"
  await finishLesson(B.page, 16);
  await B.page.waitForTimeout(3500); // automatic sync runs 2.5 s after a change
  ok(`${theme}: laptop's Day 16 reached the account`, db.row.state.days['16']?.status === 'passed');
  await A.page.goto(BASE + '#/settings');
  await A.page.click('[data-act=sync-now]');
  await A.page.waitForTimeout(800);
  await A.page.goto(BASE + '#/today');
  await A.page.waitForSelector('.hero');
  ok(`${theme}: phone now on Day 17`, (await A.page.textContent('.hero .eyebrow')).includes('17'));
  ok(`${theme}: both sessions kept`, db.row.state.sessions.length === 2);

  // ---- Sign out on laptop; delete account on phone
  B.page.once('dialog', (d) => d.accept());
  await B.page.goto(BASE + '#/settings');
  await B.page.click('[data-act=sign-out]');
  await B.page.waitForSelector('[data-act=google]');
  ok(`${theme}: sign out shows sign-in again, progress kept`, (await B.page.evaluate(() => JSON.parse(localStorage.getItem('drum90.progress.v1')).current)) === 17);
  A.page.once('dialog', (d) => d.accept());
  await A.page.goto(BASE + '#/settings');
  await A.page.click('[data-act=delete-account]');
  await A.page.waitForSelector('[data-act=google]');
  ok(`${theme}: delete account removes the stored progress`, db.deleted && db.row === null);

  // ---- privacy page
  await A.page.goto(BASE + 'privacy.html');
  ok(`${theme}: privacy page loads`, (await A.page.textContent('h1')) === 'Privacy');
  await A.page.screenshot({ path: `${OUT}/sync-${theme}-05-privacy.png`, fullPage: true });
  await browser.close();
}

const failed = checks.filter(([, c]) => !c);
console.log(`sync checks: ${checks.length - failed.length}/${checks.length} passed`);
for (const [n] of failed) console.log('  FAILED:', n);
console.log(errors.length ? 'ERRORS:\n' + [...new Set(errors)].join('\n') : 'no page errors');
process.exit(failed.length || errors.length ? 1 : 0);
