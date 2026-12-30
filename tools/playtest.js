/*
 * node tools/playtest.js [subject[/lesson or challenge]] [--out folder]
 * Plays lessons and challenges in headless Chrome like a learner would, at phone and desktop size, with some
 * mistakes on purpose. Reports stuck steps, page errors and sideways scrolling, and saves screenshots.
 * TABS=2 limits how many run at once.
 * Needs Chrome or Chromium: found on PATH, or set CHROME=/path/to/it.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { PARTS, SUBJECTS, loadSubject } from '../subjects/index.js';
import { randomFor } from '../js/core/ctf.js';

const args = process.argv.slice(2), o = args.indexOf('--out');
const out = o >= 0 ? args.splice(o, 2)[1] : join(tmpdir(), 'dotphysics-playtest'), [want = ''] = args, [wantSubject, wantLesson] = want.split('/');
mkdirSync(out, { recursive: true });
const chrome = process.env.CHROME ?? ['google-chrome', 'chromium', 'chromium-browser', 'google-chrome-stable'].find(b => spawnSync('which', [b]).status === 0);
if (!chrome) { console.error('Chrome was not found. Set CHROME=/path/to/chrome.'); process.exit(1); }

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const server = createServer((q, r) => {
  const p = join('.', normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^\/$/, '/index.html'));
  if (!existsSync(p) || p.startsWith('..')) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': MIME[extname(p)] ?? 'application/octet-stream' }).end(readFileSync(p));
}).listen(0, '127.0.0.1');
await new Promise(r => server.on('listening', r));
const base = `http://127.0.0.1:${server.address().port}/`, profile = mkdtempSync(join(tmpdir(), 'duo-chrome-')), sleep = ms => new Promise(r => setTimeout(r, ms));
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const ws = new WebSocket(await new Promise((ok, no) => { let s = ''; proc.stderr.on('data', d => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); proc.on('exit', () => no(new Error(`Chrome stopped: ${s}`))); }));
await new Promise(r => { ws.onopen = r; });
let n = 0; const waiting = {}, problems = new Set();
ws.onmessage = e => {
  const m = JSON.parse(e.data); waiting[m.id]?.(m); delete waiting[m.id];
  if (m.method === 'Runtime.exceptionThrown') problems.add(`page error: ${m.params.exceptionDetails.exception?.description}`);
  // Only our own files matter here. Web fonts have a fallback.
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/^https?:\/\/fonts\./.test(m.params.entry.url ?? '')) problems.add(`page error: ${m.params.entry.text} ${m.params.entry.url}`);
};
const send = (method, params, sessionId) => new Promise(r => { waiting[++n] = r; ws.send(JSON.stringify({ id: n, method, params, sessionId })); });

async function tab(w, h, dark) {
  const { result: { browserContextId } } = await send('Target.createBrowserContext', {});
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  const q = (m, p = {}) => send(m, p, sessionId);
  await Promise.all([q('Runtime.enable'), q('Log.enable'), q('Page.enable'), q('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 }), q('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }] })]);
  const t = {
    async run(f, ...a) { const r = (await q('Runtime.evaluate', { expression: `(${f})(${a.map(x => JSON.stringify(x)).join()})`, returnByValue: true })).result; if (r.exceptionDetails) problems.add(`playtest: ${r.exceptionDetails.exception?.description}`); return r.result?.value; },
    async until(f, ms, ...a) { for (const end = Date.now() + ms; Date.now() < end; await sleep(60)) if (await t.run(f, ...a)) return true; return false; },
    async go(hash) { await q('Page.navigate', { url: 'about:blank' }); await q('Page.navigate', { url: base + hash }); await t.until(() => !!document.querySelector('#app')?.children.length, 8000); },
    async shot(name) { writeFileSync(join(out, `${name}.png`), Buffer.from((await q('Page.captureScreenshot')).result.data, 'base64')); },
    async wide(where) { if (await t.run(() => document.documentElement.scrollWidth > innerWidth)) problems.add(`${where}: scrolls sideways`); if (await t.run(() => !!document.querySelector('.player') && document.documentElement.scrollHeight > innerHeight + 1)) problems.add(`${where}: the page scrolls behind the panel`); },
    close: () => send('Target.closeTarget', { targetId }),
  };
  return t;
}

async function lesson(l, part, [w, h, tag]) {
  const t = await tab(w, h), name = `${l.subject.id}-${l.id}-${part}${wantLesson ? `-${tag}` : ''}`, steps = l[part].steps, tried = new Set();
  await t.go(`#${part}-${l.subject.id}-${l.id}`);
  for (let k = 0; k < 40; k++) {
    if (await t.run(() => !!document.querySelector('.finish'))) break;
    const i = +await t.run(() => document.querySelector('.panel').dataset.step), s = steps[i], where = `${name} step ${i + 1} (${s.t}) ${tag}`, slip = !tried.has(i) && i % 2 === 1; tried.add(i);
    if (k === 3) {
      const kind = await t.run(() => { document.querySelector('#back').click(); return [document.querySelector('.panel').dataset.step, document.querySelector('.kind').textContent, document.querySelector('#ahead').hidden]; });
      if (+kind[0] !== 2 || kind[1] !== 'Looking back' || kind[2]) problems.add(`${where}: the back button does not show the previous step`);
      await sleep(250); await t.wide(`${where} looking back`); await t.shot(`${name}-back`); await t.run(() => document.querySelector('#ahead').click());
      if (+await t.run(() => document.querySelector('.panel').dataset.step) !== i) problems.add(`${where}: the forward button does not return`);
    }
    if (wantLesson && s.t === 'ask') { await sleep(500); await t.shot(`${name}-${i + 1}-open`); }
    if (s.t === 'build') { await t.run(() => document.querySelectorAll('.bank .tile:nth-child(-n+3)').forEach(b => b.click())); await sleep(250); await t.shot(`${name}-${i + 1}-open`); await t.run(() => { for (let b; (b = document.querySelector('.line .tile'));) b.click(); }); }
    if (s.t === 'derive' || s.t === 'solve') { await sleep(250); await t.shot(`${name}-${i + 1}-open`); }
    if (s.t === 'read') {
      if (await t.run(() => { const g = document.querySelector('.panel [data-g]'); g?.click(); return !!g && !document.querySelector('.gloss'); })) problems.add(`${where}: tapping a symbol shows nothing`);
      await sleep(250); await t.shot(`${name}-${i + 1}-open`);
    }
    if (['ask', 'read', 'guess'].includes(s.t)) await t.run(x => document.querySelector(`.opt[data-i="${x}"]`).click(), slip ? 1 : 0);
    if (s.t === 'play') await t.run(imp => {
      if (imp) { const r = document.querySelector('.controls input[type=range]'); for (const v of [r.min, r.max, r.min]) { r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); } const g = setInterval(() => { const b = document.querySelector('#give'); if (!b) clearInterval(g); else b.click(); }, 100); return; }
      const b = document.querySelector('#help'); b.hidden = false; b.click(); if (!b.hidden) b.click();
    }, !!s.impossible);
    if (s.t === 'build') await t.run((m, slip) => { for (let j = 0; j < (slip ? 1 : m); j++) document.querySelector(`.bank [data-i="${j}"]`).click(); document.querySelector('#check').click(); }, s.answer.length, slip);
    if (s.t === 'derive') await t.run((m, slip) => { if (slip) document.querySelector('.opt[data-i="1"]').click(); for (let j = 0; j < m; j++) { if (j === m - 1) window.beforeLast = 1; document.querySelector('.opt[data-i="0"]').click(); } }, s.lines.length, slip);
    if (s.t === 'solve') await t.run((v, slip) => { const f = document.querySelector('.solve input'); for (const x of slip ? [v * 3 + 1, v] : [v]) { f.value = String(x); document.querySelector('#check').click(); } }, s.answer(), slip);
    if (!await t.until(() => !!document.querySelector('.go'), 16000)) { problems.add(`${where}: stuck`); await t.shot(`${name}-${i + 1}-stuck`); break; }
    await sleep(320); await t.wide(where);
    if (slip || wantLesson || !['guess', 'ask', 'idea'].includes(s.t)) await t.shot(`${name}-${i + 1}`);
    await t.run(() => document.querySelector('.go').click());
  }
  await sleep(1500); await t.wide(`${name} end`); await t.shot(`${name}-end`);
  console.log(`${name} (${tag}): ${await t.run(() => document.querySelector('.tally dd:nth-of-type(1)') ? 'finished' : 'not finished')}`);
  await t.close();
}

/** Captures every flag of a challenge through the page: a wrong answer, a hint, then the right ones. */
async function challenge(c, [w, h, tag]) {
  const t = await tab(w, h), name = `${c.subject.id}-challenge-${c.id}${wantLesson ? `-${tag}` : ''}`, where = `${name} ${tag}`;
  await t.go(`#challenge-${c.subject.id}-${c.id}`);
  await t.run(() => { const r = [...document.querySelectorAll('.controls input[type=checkbox]')].find(x => !x.checked); r?.click(); });
  await sleep(1800); await t.wide(where); await t.shot(name);
  const secret = c.make?.(randomFor(await t.run(() => JSON.parse(localStorage.getItem('dotphysics.v1')).seed), c.key)) ?? {};
  const submit = (i, v) => t.run((i, v) => { const f = document.querySelectorAll('.flag')[i], x = f.querySelector('input'); x.value = v; x.dispatchEvent(new Event('input')); f.querySelector('button').click(); }, i, String(v));
  await submit(0, c.flags[0].near?.length ? c.flags[0].near[0][0](secret) : 12345);
  if (!await t.run(() => document.querySelector('.echo.no')?.textContent)) problems.add(`${where}: a wrong answer gets no reply`);
  await t.run(() => document.querySelector('#hint').click()); await t.run(() => document.querySelector('.desk').scrollIntoView()); await sleep(150); await t.shot(`${name}-desk`);
  for (const [i, f] of c.flags.entries()) { await submit(i, f.answer(secret)); await sleep(120); }
  if (!await t.run(() => !!document.querySelector('.won'))) problems.add(`${where}: right answers were not accepted`);
  const want = c.flags.length * Math.round(c.points / c.flags.length * .8), got = await t.run(() => parseInt(document.querySelector('.pts').textContent));
  if (got !== want) problems.add(`${where}: gave ${got} points, should be ${want}`);
  await sleep(700); await t.wide(where); await t.shot(`${name}-won`); console.log(`${name} (${tag}): finished`); await t.close();
}

async function pages(s, [w, h, tag], dark) {
  const t = await tab(w, h, dark), name = `${s.id}-${tag}${dark ? '-dark' : ''}`;
  await t.go(`#learn-${s.id}`); await sleep(500); await t.shot(`${name}-first`);
  const half = Math.ceil(s.lessons.length / 2);
  await t.run((keys, day) => {
    const d = new Date(), k = n => { const x = new Date(d); x.setDate(d.getDate() - n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
    localStorage.setItem('dotphysics.v1', JSON.stringify({ v: 2, done: Object.fromEntries(keys.map(x => [x, k(1)])), days: { [k(1)]: 24, [k(2)]: 24 }, cards: { [day]: { box: 0, due: k(0) } }, sound: true }));
  }, s.lessons.slice(0, half).flatMap((l, i) => (i === half - 1 ? [l.key] : [l.key, `${l.key}:math`])), Object.keys(s.questions)[0]);
  for (const v of ['learn', 'lab', ...(s.challenges.length ? ['challenges'] : []), 'notes', 'about', 'review', `bench-${s.id}-${s.lessons[0].id}`]) {
    await t.go(`#${v.includes('-') ? v : `${v}-${s.id}`}`); await sleep(900); await t.wide(`${name} ${v}`); await t.shot(`${name}-${v.split('-')[0]}`);
    if (v === 'learn' || v === 'notes') { await t.run(() => scrollTo(0, 620)); await sleep(150); await t.shot(`${name}-${v}-2`); }
  }
  await t.close();
}

const PHONE = [390, 800, 'phone'], DESK = [1280, 800, 'desktop'], jobs = [];
for (const m of SUBJECTS.filter(x => !wantSubject || x.id === wantSubject)) {
  const s = await loadSubject(m.id);
  s.lessons.filter(l => !wantLesson || l.id === wantLesson).forEach((l, i) => PARTS.forEach((p, j) => (wantLesson ? [PHONE, DESK] : [(i + j) % 2 ? DESK : PHONE]).forEach(z => jobs.push(() => lesson(l, p, z)))));
  s.challenges.filter(c => !wantLesson || c.id === wantLesson).forEach((c, i) => (wantLesson ? [PHONE, DESK] : [i % 2 ? PHONE : DESK]).forEach(z => jobs.push(() => challenge(c, z))));
  if (!wantLesson) jobs.push(() => pages(s, PHONE), () => pages(s, DESK), () => pages(s, DESK, true));
}
if (!jobs.length) problems.add(`nothing matches "${want}"`);
await Promise.all(Array.from({ length: +(process.env.TABS ?? 5) }, async () => { while (jobs.length) await jobs.shift()(); }));
ws.close(); server.close(); await new Promise(r => { proc.on('exit', r); proc.kill(); }); rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
console.log(`Screenshots: ${out}\n${problems.size} problems`); problems.forEach(p => console.log(`  ${p}`));
process.exit(problems.size ? 1 : 0);
