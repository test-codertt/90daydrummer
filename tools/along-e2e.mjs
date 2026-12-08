// End-to-end test of Play along with a FAKE microphone: Chromium plays a WAV of synthetic drums as the mic input.
// It walks the kit setup (quiet room, click, 8 drums, timing step), then plays along with a bar.
// Synthetic drums prove the plumbing, not accuracy on a real kit. Usage: serve the repo, then
//   node tools/along-e2e.mjs [baseUrl] [outDir]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { makeSynth, render, SR } from '../tests/synth-drums.mjs';
import { DRUMS } from '../app/listen-dsp.js';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.argv[2] || 'http://localhost:8090/';
const OUT = process.argv[3] || 'screenshots';
mkdirSync(OUT, { recursive: true });

// ---- the fake microphone: 8 s quiet, then each drum 5 times (one every 0.5 s, 1.4 s between drums), then a groove
const S = makeSynth(9), hits = [];
let t = 7.5;
for (const n of DRUMS) { for (let k = 0; k < 5; k++) { hits.push({ t, sound: S[n](0.8 + 0.2 * S.rand()) }); t += 0.5; } t += 1.4; }
const grooveFrom = t + 14;
for (let k = 0, g = grooveFrom; g < grooveFrom + 120; k++, g += 0.5) { // hi-hat + kick quarter notes
  const a = S.hh(0.9), b = S.kick(0.9), m = new Float32Array(Math.max(a.length, b.length));
  a.forEach((x, i) => (m[i] += x)); b.forEach((x, i) => (m[i] += x));
  hits.push({ t: g, sound: m });
}
const y = render(hits, grooveFrom + 125, { noise: 0.001 });
const pcm = Buffer.alloc(44 + y.length * 2);
pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + y.length * 2, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16);
pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22); pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 2, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34);
pcm.write('data', 36); pcm.writeUInt32LE(y.length * 2, 40);
y.forEach((x, i) => pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(x * 20000))), 44 + i * 2));
const wav = resolve(OUT, 'fake-mic.wav');
writeFileSync(wav, pcm);

const checks = [], errors = [];
const ok = (name, cond) => { checks.push([name, !!cond]); console.log(cond ? 'ok  ' : 'FAIL', name); };

for (const theme of ['light', 'dark']) {
  const browser = await pw.chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`, '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: theme, serviceWorkers: 'block', permissions: ['microphone'] });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${theme} pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(`${theme} console: ${m.text()}`); });
  const shot = (n) => page.screenshot({ path: `${OUT}/along-${theme}-${n}.png`, fullPage: true });

  await page.goto(BASE);
  await page.click('text=Get started');
  await page.click('[data-act=kit][data-v=acoustic]');
  await page.waitForSelector('.hero');

  // the button sits next to "Hear it" in a lesson
  await page.goto(BASE + '#/lesson/5');
  await page.waitForSelector('.segs');
  await page.click('.segs [data-act=block][data-b=play]');
  for (let i = 0; i < 6 && !(await page.locator('.along-btn').count()); i++) await page.click('.slide-nav [data-act=slide][data-d="1"]');
  ok(`${theme}: Play along button next to Hear it`, await page.locator('.player .along-btn').count() >= 1);
  await page.locator('.along-btn').first().click();
  await page.waitForSelector('[data-act=ear-from-along]');
  ok(`${theme}: first time, Play along asks to teach the kit (optional)`, (await page.textContent('main')).includes('Optional'));
  await shot('01-intro');

  // ---- kit setup, driven by the fake microphone
  await page.click('[data-act=ear-from-along]');
  await page.waitForSelector('[data-act=ear-go]');
  await shot('02-setup-start');
  await page.click('[data-act=ear-go]');
  await page.waitForSelector('text=Stay quiet');
  await page.waitForSelector('h1:text-is("Kick")', { timeout: 15000 });
  await shot('03-setup-kick');
  const order = DRUMS.map((d) => ({ kick: 'Kick', sn: 'Snare', hh: 'Hi-hat', t1: 'Tom 1', t2: 'Tom 2', ft: 'Floor tom', ride: 'Ride', crash: 'Crash' }[d]));
  let reached = 0;
  for (const name of order.slice(1)) {
    try { await page.waitForSelector(`h1:text-is("${name}")`, { timeout: 12000 }); reached++; } catch { break; }
  }
  ok(`${theme}: setup heard 5 hits of each drum and moved through all 8 (${reached + 1}/8)`, reached === 7);
  await page.waitForSelector('[data-act=ear-timing]', { timeout: 15000 });
  await shot('04-setup-timing');
  await page.click('[data-act=ear-timing]');
  await page.waitForSelector('[data-act=ear-timing-skip]', { timeout: 20000 }); // the fake mic doesn't play along with the clicks
  ok(`${theme}: timing step explains a miss and offers a retry or skip`, (await page.textContent('#ear-msg')).includes("Didn't hear enough"));
  await page.click('[data-act=ear-timing-skip]');
  await page.waitForSelector('#ear-heard');
  const kit = await page.evaluate(() => JSON.parse(localStorage.getItem('drum90.ear.v1')));
  ok(`${theme}: kit saved on this device with 8 drums and a delay`, kit && Object.keys(kit.drums).length === 8 && typeof kit.offset === 'number');
  ok(`${theme}: kit is not in the synced progress`, !(await page.evaluate(() => localStorage.getItem('drum90.progress.v1'))).includes('"drums"'));
  // the try-it screen names what it hears once the groove (kick + hi-hat) starts
  await page.waitForFunction(() => /Kick|Hi-hat/.test(document.getElementById('ear-heard')?.textContent || ''), null, { timeout: 30000 });
  const heard = await page.textContent('#ear-heard');
  ok(`${theme}: try-it screen names the drums (${heard.trim()})`, /Kick \+ Hi-hat|Hi-hat \+ Kick/.test(heard));
  await shot('05-setup-done');
  await page.click('[data-act=ear-done]');
  ok(`${theme}: Done returns to Play along`, /#\/along\//.test(page.url()));
  ok(`${theme}: mic off after leaving setup`, await page.evaluate(async () => !(await import('./app/listen.js')).listening()));

  // ---- play along with "Hi-hat + kick" quarter notes while the fake mic plays the same groove
  await page.waitForSelector('#al-go');
  await shot('06-along-ready');
  await page.click('#al-go');
  await page.waitForTimeout(9000);
  const marks = await page.evaluate(() => [...document.querySelectorAll('.lanes .cell')].filter((c) => /good|early|late|wrong|miss/.test(c.className)).length);
  ok(`${theme}: hits are marked on the lanes (${marks} cells)`, marks > 0);
  const msg = await page.textContent('#al-msg');
  ok(`${theme}: feedback line updates (${msg.trim()})`, /on time|early|late|Heard|Extra/.test(msg));
  const wrongDrum = await page.evaluate(() => document.querySelectorAll('.lanes .cell.wrong').length);
  ok(`${theme}: no wrong-drum marks for kick + hi-hat`, wrongDrum === 0);
  await shot('07-along-playing');
  await page.click('#al-go');
  const sum = await page.textContent('#al-sum');
  ok(`${theme}: summary after Stop (${sum.trim().slice(0, 60)}…)`, /bars? played/.test(sum));
  await shot('08-along-stopped');
  await page.goto(BASE + '#/settings');
  await page.waitForSelector('[data-act=ear-forget]');
  ok(`${theme}: Settings shows Play along with the learned drums`, (await page.textContent('main')).includes('kick, snare, hi-hat'));
  await page.locator('[data-act=ear-forget]').scrollIntoViewIfNeeded();
  await shot('09-settings');
  ok(`${theme}: leaving Play along turned the mic off`, await page.evaluate(async () => !(await import('./app/listen.js')).listening()));
  page.once('dialog', (d) => d.accept());
  await page.click('[data-act=ear-forget]');
  await page.waitForSelector('text=Teach it my kit');
  ok(`${theme}: Forget my kit removes it`, (await page.evaluate(() => localStorage.getItem('drum90.ear.v1'))) === null);
  await browser.close();
}

const failed = checks.filter(([, c]) => !c);
console.log(`along checks: ${checks.length - failed.length}/${checks.length} passed`);
console.log(errors.length ? 'ERRORS:\n' + [...new Set(errors)].join('\n') : 'no page errors');
process.exit(failed.length || errors.length ? 1 : 0);
