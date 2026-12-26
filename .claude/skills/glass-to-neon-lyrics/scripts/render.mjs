#!/usr/bin/env node
// usage: node render.mjs <workdir> check | stills [t1,t2,...] | full [--workers N] [--force]
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { cpus } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), [dir0, mode, ...rest] = process.argv.slice(2);
if (!dir0 || !['check', 'stills', 'full'].includes(mode)) { console.error('usage: render.mjs <workdir> check|stills [times]|full [--workers N] [--force]'); process.exit(2); }
const dir = path.resolve(dir0), J = f => JSON.parse(readFileSync(path.join(dir, f), 'utf8')), P = J('plan.json'), A = J('words.json'), WD = A.words;
P.fps ||= 30; P.duration ||= A.duration; P.fadeOut ||= 1.6;
const die = m => { console.error(m); process.exit(1); };

// ---- the plan must show every word once, use every clip once and leave no gaps ----
{
  const E = [], use = new Map(), put = (i, where, s, e) => { if (!WD[i]) return E.push(`${where}: no word ${i}`); if (use.has(i)) E.push(`word ${i} "${WD[i].w}" is in ${use.get(i)} and ${where}`); use.set(i, where); if (WD[i].s < s - .02 || WD[i].s >= e) E.push(`${where}: "${WD[i].w}" is sung at ${WD[i].s}, outside ${s}-${e}`); };
  P.card.lines.forEach(l => WD.filter(w => w.line === l).forEach(w => put(w.i, 'card', 0, P.card.end)));
  P.shots.forEach((s, n) => s.phrases.forEach(p => { p.rows.forEach(r => { if (!['small', 'big', 'script'].includes(r.style)) E.push(`shot ${n + 1}: unknown style ${r.style}`); r.words.forEach(i => put(i, `shot ${n + 1}`, s.start, s.end)); }); const [x, y, w, h] = p.box; if (x < 60 || y < 50 || x + w > 1860 || y + h > 1030) E.push(`shot ${n + 1}: box ${p.box} leaves the safe area`); }));
  P.key.rows.flat().forEach(i => put(i, 'key line', P.key.start, P.key.end)); P.neon.phrases.forEach(p => { if (p.length > 5) E.push(`neon phrase of ${p.length} words: keep to 5`); p.forEach(i => put(i, 'neon', P.neon.start, P.neon.end)); });
  WD.forEach(w => use.has(w.i) || E.push(`word ${w.i} "${w.w}" is never shown`));
  const sg = [{ n: 'card', start: 0, end: P.card.end }, ...P.shots.map((s, i) => ({ n: `shot ${i + 1}`, ...s })), { n: 'key line', ...P.key }, { n: 'neon', ...P.neon }].sort((a, b) => a.start - b.start);
  sg.forEach((s, i) => { if (i && Math.abs(s.start - sg[i - 1].end) > .001) E.push(`${sg[i - 1].n} ends at ${sg[i - 1].end} but ${s.n} starts at ${s.start}`); if (s.end <= s.start) E.push(`${s.n} has no length`); });
  if (sg[0].n !== 'card' || sg.at(-1).n !== 'neon') E.push('the card must come first and neon last'); if (Math.abs(P.neon.end - P.duration) > .05) E.push(`neon must end with the song at ${P.duration}`);
  const ks = P.key.rows.flat(); if (P.key.end - WD[ks.at(-1)].s < 1) E.push('key line needs at least 1 s after its last word starts, for the letters to grow');
  const cl = [...P.shots, P.key, ...P.neon.clips].filter(c => c.kind !== 'fire'), seen = new Set();
  for (const c of cl) { if (seen.has(c.src)) E.push(`${c.src} is used twice`); seen.add(c.src); const f = path.join(dir, c.src, c.kind === 'still' ? '' : `${String(c.frames).padStart(5, '0')}.jpg`); if (!existsSync(f)) E.push(`missing ${f}`); }
  for (const f of [P.cover, P.audio]) if (!existsSync(path.join(dir, f))) E.push(`missing ${f}`);
  if (E.length) die('plan.json problems:\n- ' + E.join('\n- ')); console.log(`plan ok: ${WD.length} words, ${seen.size} clips, ${P.duration} s`); if (mode === 'check') process.exit(0);
}
const master = path.join(dir, 'video-1080p.mp4'), small = path.join(dir, 'video-720p-whatsapp.mp4');
if (mode === 'full' && !rest.includes('--force')) { const old = [master, small].filter(existsSync); if (old.length) die('already exists, ask the user before using --force:\n' + old.join('\n')); }

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const srv = createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u === '/' ? path.join(here, 'engine.html') : u === '/__engine.js' ? path.join(here, 'engine.js') : path.join(dir, path.normalize(u));
  if (!f.startsWith(here) && !f.startsWith(dir + path.sep) || !existsSync(f) || !statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); createReadStream(f).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${srv.address().port}/`;
let chromium; for (const from of [path.join(dir, 'x.js'), import.meta.url]) { try { ({ chromium } = createRequire(from)('playwright')); break; } catch {} } if (!chromium) die('playwright not found: npm i playwright in the work folder');
const open = async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', e => console.error('page:', e.message)); await p.goto(url); await p.evaluate(() => window.ready); return { b, p }; };
const ff = (...a) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: 'inherit' }); if (r.status) die('ffmpeg failed: ' + a.join(' ')); };

if (mode === 'stills') {
  const end = ids => WD[ids.at(-1)], T = new Set(); let ts = rest[0]?.split(',').map(Number);
  if (!ts) { const L = P.card.lines, m = WD.filter(w => w.line === L[L.length >> 1]), c = m[m.length >> 1]; T.add((c.s + c.e) / 2); T.add(P.card.end - .12); T.add(P.card.end + .3);
    P.shots.forEach(s => s.phrases.forEach(p => { const w = WD[Math.max(...p.rows.flatMap(r => r.words))], nx = Math.min(s.end, WD[w.i + 1]?.s ?? s.end); T.add(Math.max(w.s + .1, Math.min(w.s + .9, w.e - .02, nx - .3 > w.s + .1 ? nx - .3 : nx - .05))); }));
    const k = end(P.key.rows.flat()); T.add(k.s + .2); T.add(P.key.end - .45); P.neon.phrases.forEach(p => T.add(end(p).s + .25)); T.add(P.duration - P.fadeOut - .1); ts = [...T].sort((a, b) => a - b); }
  const sd = path.join(dir, 'stills'); rmSync(sd, { recursive: true, force: true }); mkdirSync(sd); const { b, p } = await open();
  for (const [i, t] of ts.entries()) { writeFileSync(path.join(sd, `s${String(i + 1).padStart(3, '0')}.jpg`), Buffer.from(await p.evaluate(n => grab(n, 'image/jpeg', .92), Math.round(t * P.fps)), 'base64')); console.log(`s${String(i + 1).padStart(3, '0')}.jpg  ${t.toFixed(2)} s`); }
  await b.close(); srv.close(); const cols = ts.length < 7 ? 2 : 3; ff('-framerate', '1', '-i', path.join(sd, 's%03d.jpg'), '-vf', `scale=640:-1,tile=${cols}x${Math.ceil(ts.length / cols)}:padding=8:margin=8`, '-frames:v', '1', '-q:v', '2', path.join(dir, 'contact-sheet.jpg')); console.log(path.join(dir, 'contact-sheet.jpg'));
} else {
  const total = Math.round(P.duration * P.fps), wi = rest.indexOf('--workers'), n = Math.max(1, wi >= 0 ? +rest[wi + 1] : Math.min(6, cpus().length - 1)), sg = path.join(dir, 'segments'); rmSync(sg, { recursive: true, force: true }); mkdirSync(sg); let done = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: n }, async (_, k) => { const a = Math.floor(total * k / n), z = Math.floor(total * (k + 1) / n), { b, p } = await open();
    const f = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(P.fps), '-i', '-', '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-maxrate', '24M', '-bufsize', '48M', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', path.join(sg, `${k}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] }), fin = new Promise((r, x) => f.on('close', c => c ? x(Error('ffmpeg ' + c)) : r()));
    for (let i = a; i < z; i++) { const d = Buffer.from(await p.evaluate(n => grab(n, 'image/jpeg', .95), i), 'base64'); if (!f.stdin.write(d)) await new Promise(r => f.stdin.once('drain', r)); if (++done % 150 === 0) console.log(`${done}/${total} frames, ${(done / (Date.now() - t0) * 1e3).toFixed(1)} fps`); }
    f.stdin.end(); await fin; await b.close(); })); srv.close();
  writeFileSync(path.join(sg, 'list.txt'), Array.from({ length: n }, (_, k) => `file '${k}.mp4'`).join('\n'));
  const D = P.duration, af = `afade=t=in:d=0.4,afade=t=out:st=${(D - P.fadeOut).toFixed(3)}:d=${P.fadeOut}`; ff('-f', 'concat', '-safe', '0', '-i', path.join(sg, 'list.txt'), '-i', path.join(dir, P.audio), '-map', '0:v', '-map', '1:a:0', '-c:v', 'copy', '-af', af, '-c:a', 'aac', '-b:a', '320k', '-t', String(D), '-movflags', '+faststart', master);
  // two-pass, aimed at 18 MB so it always lands under 20
  const vb = Math.min(3500, Math.floor(18e6 * 8 / D / 1000 - 128)), log = path.join(sg, 'pass'), v = ['-vf', 'scale=1280:720:flags=lanczos,hqdn3d=1.5:1.5:4:4', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-b:v', `${vb}k`, '-maxrate', `${vb * 2}k`, '-bufsize', `${vb * 3}k`, '-passlogfile', log];
  ff('-i', master, ...v, '-pass', '1', '-an', '-f', 'null', '-'); ff('-i', master, ...v, '-pass', '2', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', small);
  const mb = statSync(small).size / 1e6; rmSync(sg, { recursive: true, force: true }); console.log(`${master}  ${(statSync(master).size / 1e6).toFixed(1)} MB\n${small}  ${mb.toFixed(1)} MB`); if (mb >= 20) die('720p copy is over 20 MB');
}
