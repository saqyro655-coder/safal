// Storybook tower: painted frame + slow push + dissolve + low particles + crimson word tower.
// frame(n) depends only on n, so any frame can be drawn on its own.
const Q = new URLSearchParams(location.search), DIR = Q.get('dir'), S = +(Q.get('s') || 1), W = 1080, H = 1920, FPS = 30;
const LOOK = {
  light: '#a50d1e', dark: '#f3283a',          // crimson for pale bands, a brighter crimson for night bands
  lightRim: '#fff3dc', darkRim: '#ffe9c4',    // thin halo that keeps the edge clean
  dissolve: .7, push: .075, blurIn: .36, blur: 26, out: .30, grain: .05, vignette: .30,
  box: [80, 250, 920, 560],                   // x, y, w, h: the plain upper-middle band
  maxWord: 330,
};
const cv = document.getElementById('c'); cv.width = W * S; cv.height = H * S; const g = cv.getContext('2d', { willReadFrequently: true });
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), pr = (t, a, b) => cl((t - a) / (b - a)), sm = x => x * x * (3 - 2 * x), mix = (a, b, x) => a + (b - a) * x, { sin, cos, abs, floor, PI } = Math;
const h1 = n => { let t = (n * 7919 + 13) | 0; t = t + 0x6D2B79F5 | 0; t = Math.imul(t ^ t >>> 15, 1 | t); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let P, WD, L, N, GR, dot; const img = new Map(), url = f => `/p/${DIR}/${f}`;
const load = f => { if (!img.has(f)) { if (img.size > 48) img.delete(img.keys().next().value); img.set(f, new Promise((o, x) => { const i = new Image(); i.onload = () => i.decode().then(() => o(i), () => o(i)); i.onerror = () => x(Error('cannot load ' + f)); i.src = url(f); })); } return img.get(f); };
const frameOf = (s, t) => { if (!s.frames) return s.src; const slot = s.end - s.start + L.dissolve, len = s.frames / FPS, sp = Math.max(.5, Math.min(1, len / slot)); let k = Math.max(0, t - s.start + L.dissolve / 2) * sp * FPS; const n = s.frames - 1; k %= 2 * n; if (k > n) k = 2 * n - k; return `${s.src}/${String(floor(k) + 1).padStart(5, '0')}.jpg`; };
async function cover(s, t, ctx) { const i = await load(frameOf(s, t)), u = pr(t, s.start - L.dissolve / 2, s.end + L.dissolve / 2), push = s.push ?? L.push, z = 1.005 + push * (s.pull ? 1 - u : u), [fx, fy] = s.focus || [.5, .7], k = Math.max(W / i.width, H / i.height) * z, w = i.width * k, h = i.height * k, dx = (s.pan || 0) * (u - .5); ctx.drawImage(i, cl(-(w - W) * fx + dx, W - w, 0), -(h - H) * fy, w, h); }

// ---- particles: always in the lower part, never in the lyric band ----
const TOP = 900; function specks(kind, t, a, sd) {
  if (kind === 'none') return; const n = { fireflies: 26, dust: 44, embers: 34, petals: 20 }[kind] || 0; g.save();
  for (let i = 0; i < n; i++) { const h = k => h1(i * 19 + k + sd * 977), span = H + 60 - TOP; let x, y, r;
    if (kind === 'petals') { y = TOP + 120 + (span * h(1) + t * (70 + 70 * h(2))) % span; x = W * h(3) + 60 * sin(t * (.8 + h(4)) + i); g.globalAlpha = a * .9 * sm(pr(y, TOP + 120, TOP + 320)); g.fillStyle = i % 3 ? '#f29a1f' : '#ffc53d'; g.save(); g.translate(x, y); g.rotate(t * (1 + h(5)) + i); g.scale(.35 + .65 * abs(sin(t * 2 * (.6 + h(6)) + i)), 1); r = 8 + 9 * h(7); g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(r, 0, 0, r); g.quadraticCurveTo(-r * .8, 0, 0, -r); g.fill(); g.restore(); continue; }
    const v = kind === 'embers' ? 70 + 90 * h(2) : kind === 'dust' ? 10 + 16 * h(2) : 12 + 26 * h(2); y = H + 30 - (span * h(1) + t * v) % span; x = W * ((h(3) * 1.2 - .1 + t * .006 * (h(8) - .3)) % 1.1) + (kind === 'fireflies' ? 70 : 26) * sin(t * (.5 + .8 * h(4)) + i) + (kind === 'fireflies' ? 30 * sin(t * 1.7 * (.5 + h(5)) + i * 2) : 0);
    const tw = kind === 'fireflies' ? sm(.5 + .5 * sin(t * (1.3 + 1.8 * h(6)) + i * 2.1)) : .55 + .45 * sin(t * 2 * (.5 + h(6)) + i), fade = sm(pr(y, TOP, TOP + 260)); r = { fireflies: 26 + 18 * h(7), dust: 7 + 14 * h(7) ** 3, embers: 10 + 12 * h(7) }[kind];
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * tw * fade * (kind === 'dust' ? .6 : .95); g.drawImage(dot[kind], x - r, y - r, r * 2, r * 2); }
  g.restore();
}
const mkDot = (c0, c1) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fffbe4'); q.addColorStop(.14, c0); q.addColorStop(.42, c1); q.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return c; };

// ---- the tower: rows are broken and sized so the block fills the band ----
const font = px => `${P.fontWeight || 400} ${px}px "Tower"`, U = 200;
function tower(ids, box, cut) {   // cut: words per row, e.g. [2, 2]; left out, the best break is found
  g.font = font(U); const m = ids.map(i => { const q = g.measureText(WD[i].d), w = q.actualBoundingBoxRight + q.actualBoundingBoxLeft; return { i, w: q.width, up: q.actualBoundingBoxAscent, dn: q.actualBoundingBoxDescent, ink: w }; }), sp = U * .22, gap = U * .20, n = m.length; let best;
  for (let b = 0; b < 1 << (n - 1); b++) { const rows = [[]]; m.forEach((w, k) => { rows.at(-1).push(w); if (b >> k & 1) rows.push([]); }); if (cut ? rows.map(r => r.length).join() !== cut.join() : rows.length > 4) continue;
    const R = rows.map(r => ({ r, w: r.reduce((a, q) => a + q.w, 0) + sp * (r.length - 1), up: Math.max(...r.map(q => q.up)), dn: Math.max(...r.map(q => q.dn)) }));
    let k = R.map(q => Math.min(L.maxWord / U, box[2] / q.w)); const lo = Math.min(...k); k = k.map(v => Math.min(v, lo * 1.5));            // no row more than 1.5x another
    const hh = R.reduce((a, q, j) => a + (q.up + q.dn) * k[j], 0) + gap * lo * (R.length - 1), f = Math.min(1, box[3] / hh); k = k.map(v => v * f);
    const area = R.reduce((a, q, j) => a + q.w * k[j] * (q.up + q.dn) * k[j], 0) / (box[2] * box[3]), score = Math.min(...k) * 1.3 + area; if (!best || score > best.score) best = { score, R, k, h: hh * f, gap: gap * lo * f }; }
  let y = box[1] + (box[3] - best.h) / 2; const out = []; best.R.forEach((q, j) => { const k = best.k[j]; y += q.up * k; let x = box[0] + (box[2] - q.w * k) / 2; for (const w of q.r) { out.push({ i: w.i, x: x + w.w * k / 2, y, px: U * k, up: w.up * k, dn: w.dn * k, w: w.w * k }); x += (w.w + sp) * k; } y += q.dn * k + best.gap; }); return out;
}
function words(s, t) { for (const p of s.phrases) { const a = WD[p.words[0]].s - .15; if (t < a || t > p.out + .02) continue; const o = sm(pr(t, p.out - p.fade, p.out)), dark = s.band === 'dark', ink = s.ink || L[s.band], rim = L[s.band + 'Rim'];
    for (const w of p.lay) { const z = WD[w.i], u = pr(t, z.s - .10, z.s - .10 + Math.min(L.blurIn, Math.max(.15, (p.out - z.s) * .6 + .06))); if (u <= 0) continue; const e = 1 - (1 - u) ** 3, bl = (L.blur * (1 - e) + 20 * o) * S, al = sm(cl(u * 1.6)) * (1 - o), sing = t > z.s && t < z.e ? sin(PI * pr(t, z.s, z.e)) : 0, k = mix(1.16, 1, e) + .018 * sing + .03 * o;
      g.save(); g.globalAlpha = al; if (bl > .4) g.filter = `blur(${bl.toFixed(1)}px)`; const cy = w.y - (w.up - w.dn) / 2; g.translate(w.x, cy); g.scale(k, k); g.translate(0, w.y - cy); g.font = font(w.px); g.textAlign = 'center'; g.lineJoin = 'round';
      g.shadowColor = dark ? 'rgba(4,4,24,.75)' : 'rgba(255,240,208,.95)'; g.shadowBlur = w.px * (dark ? .16 : .12) * S; g.strokeStyle = rim; g.lineWidth = w.px * (dark ? .05 : .035); g.strokeText(z.d, 0, 0); g.shadowColor = 'transparent';
      g.fillStyle = ink; g.fillText(z.d, 0, 0); g.restore(); } } }

window.frame = async (n, q = .94) => {
  const t = n / FPS, d = L.dissolve; g.setTransform(S, 0, 0, S, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const live = P.shots.filter((s, i) => t >= (i ? s.start - d / 2 : 0) && t < (i < P.shots.length - 1 ? s.end + d / 2 : 1e9)); const vis = [];
  for (const [j, s] of live.entries()) { const a = j ? sm(pr(t, s.start - d / 2, s.start + d / 2)) : 1; g.globalAlpha = a; await cover(s, t, g); g.globalAlpha = 1; vis.push([s, a]); }
  vis.forEach(([s, a], j) => specks(s.fx, t, j < vis.length - 1 ? 1 - vis[j + 1][1] : a, P.shots.indexOf(s)));
  const v = g.createRadialGradient(W / 2, H * .5, 760, W / 2, H * .5, 1330); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(24,8,4,${L.vignette})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
  for (const [s] of vis) words(s, t);
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = L.grain * 2; g.translate(-(n * 73 % 240), -(n * 131 % 240)); g.fillStyle = GR; g.fillRect(0, 0, W + 240, H + 240); g.restore();
  const f = 1 - sm(pr(t, 0, .5)) * (1 - sm(pr(t, P.end - .8, P.end - .05))); if (f > 0) { g.fillStyle = `rgba(10,5,4,${f})`; g.fillRect(0, 0, W, H); } return cv.toDataURL('image/jpeg', q).split(',')[1];
};
// brightness and busyness of the lyric box of one shot, for "plan" and "check"
window.band = async (src, box) => { const i = await load(src), c = document.createElement('canvas'); c.width = 54; c.height = 96; const x = c.getContext('2d'), k = Math.max(54 / i.width, 96 / i.height); x.drawImage(i, (54 - i.width * k) / 2, (96 - i.height * k) / 2, i.width * k, i.height * k); const d = x.getImageData(box[0] / 20, box[1] / 20, box[2] / 20, box[3] / 20).data, lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, Y = []; for (let j = 0; j < d.length; j += 4) Y.push(.2126 * lin(d[j]) + .7152 * lin(d[j + 1]) + .0722 * lin(d[j + 2])); const m = Y.reduce((a, b) => a + b) / Y.length; const pv = Y.map(v => Math.sqrt(v)), pm = pv.reduce((a, b) => a + b) / pv.length; return { y: m, busy: Math.sqrt(pv.reduce((a, b) => a + (b - pm) ** 2, 0) / pv.length) }; };
window.lum = c => { const p = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * p[0] + .7152 * p[1] + .0722 * p[2]; };
window.LOOK = LOOK;
window.ready = (async () => {
  dot = { fireflies: mkDot('rgba(255,236,120,1)', 'rgba(220,200,40,.28)'), dust: mkDot('rgba(255,226,160,.9)', 'rgba(255,190,90,.2)'), embers: mkDot('rgba(255,170,60,1)', 'rgba(255,80,20,.35)') };
  const c = document.createElement('canvas'); c.width = c.height = 240; const x = c.getContext('2d'), im = x.createImageData(240, 240); for (let i = 0; i < 57600; i++) { const v = 128 + (h1(i) - .5) * 190; im.data.set([v, v, v, 255], i * 4); } x.putImageData(im, 0, 0); GR = g.createPattern(c, 'repeat');
  if (Q.has('bare')) return 0; const r = await fetch(url('plan.json')); if (!r.ok) return 0; P = await r.json(); WD = (await (await fetch(url('words.json'))).json()).words; L = { ...LOOK, ...P.look };
  for (const f of P.fonts) { const F = new FontFace('Tower', `url(${url(f.file)})`, f.range ? { unicodeRange: f.range } : {}); document.fonts.add(await F.load()); }
  WD.forEach(w => w.d ??= w.w); P.shots.forEach((s, i) => { s.end = P.shots[i + 1]?.start ?? P.end; s.phrases.forEach((p, j) => { const nx = s.phrases[j + 1]; p.out = nx ? WD[nx.words[0]].s - .06 : i === P.shots.length - 1 ? P.end - .1 : s.end + L.dissolve * .2; const next = P.shots[i + 1]?.phrases[0]; if (!nx && next) p.out = Math.min(p.out, WD[next.words[0]].s - .06); p.lay = tower(p.words, p.box || s.box || L.box, p.rows); }); });
  // a tight gap gets a quicker fade, so the last word of a tower is still read before the next tower lands
  P.shots.forEach(s => s.phrases.forEach(p => { const z = WD[p.words.at(-1)].s; p.fade = Math.min(L.out, Math.max(.10, (p.out - z) * .3)); }));
  return Math.round(P.end * FPS);
})();
window.moments = () => P.shots.flatMap(s => s.phrases.map(p => Math.min(WD[p.words.at(-1)].s + .4, p.out - p.fade - .02)));
window.info = () => P.shots.map(s => ({ src: s.frames ? s.src + '/00001.jpg' : s.src, band: s.band, ink: s.ink || L[s.band], box: s.box || L.box, small: Math.min(...s.phrases.flatMap(p => p.lay.map(w => w.px)), 999) }));
