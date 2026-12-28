// Glass-to-neon engine. drawFrame(n) depends only on n and plan.json, never on the clock or
// Math.random, so frames can be rendered in any order by several workers and always match.
const W = 1920, H = 1080, TAU = Math.PI * 2;
const LOOK = {
  sans: 'Inter, "Extra Sans", sans-serif', script: '"Great Vibes", "Extra Sans", cursive',
  wallBg: '#160203', wallA: '#6d0a12', wallB: '#47060c', red: '#e3131f',
  pink: '#ff4fa8', pinkCore: '#fff0f8', plum: '#1d0319',
  tilt: 0.24, roll: -0.025, wallSpeed: 38, push: 0.08, grain: 0.10, vignette: 0.42, floor: 790,
  natural: false, rain: 1, wet: '255,200,228', shade: '18,0,16', dimEdge: 'rgba(150,50,105,.8)', dimFill: 'rgba(60,14,44,.75)',   // ending: keep the clip's own colours, rain amount, water and shadow colours
  tint: '#ff5cae', neonLight: 0.92,                        // colour and brightness of the clips in the neon ending
};
const cv = document.getElementById('c'), g = cv.getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, a, b) => clamp((t - a) / (b - a || 1e-6));
const smooth = x => x * x * (3 - 2 * x), outC = x => 1 - (1 - x) ** 3, mix = (a, b, x) => a + (b - a) * x;
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = n => rng(n * 7919 + 13)();
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return [c, c.getContext('2d')]; };
const font = (wt, px, fam = LOOK.sans) => `${wt} ${px}px ${fam}`;
let P, WD, cover, wall, noise, shards, keyGeo, B;            // B: scratch buffers

// ---------- media -------------------------------------------------------------------
const cache = new Map();
function img(url) {
  if (!cache.has(url)) {
    if (cache.size > 24) cache.delete(cache.keys().next().value);
    cache.set(url, (async () => { const r = await fetch(url); if (!r.ok) throw Error('missing ' + url); return createImageBitmap(await r.blob()); })());
  }
  return cache.get(url);
}
// Clip picture for time t in slot [s,e]. Short clips slow down to half speed, then run
// forward and back, so one clip can fill its own slot.
async function media(c, t, s, e, push = LOOK.push) {
  const [k, x] = B.media; x.globalAlpha = 1; x.filter = 'none';
  if (c.kind === 'fire') { fire(x, t); return k; }
  let a, b, f = 0;
  if (c.kind === 'still') a = await img(c.src);
  else {
    const N = c.frames, slot = Math.max(1, (e - s) * P.fps), sp = clamp(N / slot, 0.5, 1);
    let i = Math.max(0, (t - s) * P.fps * sp);
    const span = Math.max(1, N - 1); i %= 2 * span; if (i > span) i = 2 * span - i;
    const i0 = Math.floor(i); f = i - i0;
    const u = n => `${c.src}/${String(Math.min(N, n + 1)).padStart(5, '0')}.jpg`;
    a = await img(u(i0)); if (f > 0.02) b = await img(u(i0 + 1));
  }
  const z = 1 + push * prog(t, s, e), [fx, fy] = c.focus || [0.5, 0.5];
  const put = im => {
    const r = Math.max(W / im.width, H / im.height) * z, w = im.width * r, h = im.height * r;
    x.drawImage(im, (W - w) * fx, (H - h) * fy, w, h);
  };
  put(a); if (b) { x.globalAlpha = f; put(b); x.globalAlpha = 1; }
  return k;
}
const LAT = (() => { const R = rng(991); return Float32Array.from({ length: 65536 }, R); })();
function vnoise(x, y, s) {
  const X = Math.floor(x), Y = Math.floor(y), u = smooth(x - X), v = smooth(y - Y), a = (X + s * 37) & 255, b = (a + 1) & 255, c = ((Y + s * 91) & 255) << 8, d = ((Y + s * 91 + 1) & 255) << 8;
  return mix(mix(LAT[c + a], LAT[c + b], u), mix(LAT[d + a], LAT[d + b], u), v);
}
function fire(x, t) {                                      // rising tongues: thin ridges in warped noise
  const [c, q] = B.fire, w = c.width, h = c.height, d = q.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = j / h, X = i / 270 * 9, Y = v * 3.2, wx = X + 1.5 * (vnoise(X * .7, Y * 1.1 + t * 1.5, 5) - .5) + .5 * (vnoise(X * 2, Y * 2.4 + t * 3, 6) - .5);
    const n1 = vnoise(wx, Y + t * 2.1, 1), n2 = vnoise(wx * 2.1, Y * 1.9 + t * 3.4, 2), n3 = vnoise(wx * 4.3, Y * 3.6 + t * 5.2, 3), n4 = vnoise(wx * 9, Y * 7 + t * 8, 4);
    const rg = 1 - Math.abs(2 * n2 - 1), n = .46 * n1 + .28 * rg + .17 * n3 + .09 * n4, e = clamp((n - .36) * 1.9 + v * .34), o = (j * w + i) * 4;
    d.data[o] = 255 * clamp(.2 + e * 1.75); d.data[o + 1] = 255 * clamp(e * e * 1.45 - .02); d.data[o + 2] = 255 * clamp(e ** 4 * 1.0); d.data[o + 3] = 255;
  }
  q.putImageData(d, 0, 0); x.imageSmoothingQuality = 'high'; x.filter = 'blur(2px)'; x.drawImage(c, -4, -4, W + 8, H + 8); x.filter = 'none';
}

// ---------- text --------------------------------------------------------------------
const joined = ids => ids.some(i => /[\u0600-\u06ff\u0900-\u0dff]/.test(WD[i].w));   // letters that touch: never track them
const up = i => WD[i].w.toUpperCase();
function rowLayout(ids, wt, px, fam, text, track = 0, gap = 0.27) {
  if (joined(ids)) track = 0; g.save(); g.font = font(wt, px, fam); g.letterSpacing = track * px + 'px';
  let x = 0; const it = ids.map(i => { const s = text(i), w = g.measureText(s).width; const o = { i, s, x, w }; x += w + (gap + track) * px; return o; });
  g.restore(); return { it, w: x - (gap + track) * px, px, track, tall: joined(ids) };
}
function fitRow(ids, wt, max, width, fam, text, track, gap) {
  let r = rowLayout(ids, wt, max, fam, text, track, gap);
  return r.w > width ? rowLayout(ids, wt, max * width / r.w, fam, text, track, gap) : r;
}

// ---------- part 1: wall, card, cracks, shards ----------------------------------------
function buildWall() {
  const ids = P._card.flat(), rows = [];
  for (let r = 0; r < 6; r++) {
    const s = ids.slice(r * 3 % ids.length).concat(ids.slice(0, r * 3 % ids.length)).map(up).join('  ') + '  ';
    g.font = font(900, 250); let one = g.measureText(s).width, n = Math.ceil(3000 / one), str = s;
    if (one > 9000) { let k = s.length; while (g.measureText(s.slice(0, k)).width > 9000) k = s.lastIndexOf(' ', k - 1); str = s.slice(0, k) + '  '; one = g.measureText(str).width; n = 1; }
    const [c, x] = mk(one * n, 270);
    x.font = font(900, 250); x.textBaseline = 'middle'; x.fillStyle = r % 2 ? LOOK.wallB : LOOK.wallA; x.fillText(str.repeat(n), 0, 145);
    rows.push(c);
  }
  return rows;
}
function drawWall(t) {
  const [c, x] = B.wall; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = LOOK.wallBg; x.fillRect(0, 0, W, H);
  x.translate(W / 2, H / 2); x.rotate(-0.07); x.translate(-W / 2 - 150, -H / 2 - 160);
  wall.forEach((s, r) => {
    const off = ((r % 2 ? -1 : 1) * LOOK.wallSpeed * (1 + r % 3 * 0.18) * t + r * 431) % s.width;
    for (let X = -((off % s.width) + s.width) % s.width; X < W + 400; X += s.width) x.drawImage(s, Math.round(X * 4) / 4, r * 236);
  });
  x.setTransform(1, 0, 0, 1, 0, 0);
  const v = x.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 1150); v.addColorStop(0, 'rgba(190,14,26,.16)'); v.addColorStop(1, 'rgba(6,0,1,.72)');
  x.fillStyle = v; x.fillRect(0, 0, W, H); return c;
}
const CW = 1440, CH = 760, LX = 590, LW = 780;
function buildCardLines() {
  return P._card.map(ids => {
    let px = 74, rows;
    for (; ; px -= 4) {                                    // at most three rows, no word wider than the column
      rows = [[]]; let x = 0, wide = false; g.font = font(800, px);
      for (const i of ids) { const w = g.measureText(WD[i].w).width; wide ||= w > LW; if (x && x + w > LW) { rows.push([]); x = 0; } rows.at(-1).push({ i, x, w }); x += w + px * 0.26; }
      if ((rows.length <= 3 && !wide) || px <= 30) break;
    }
    return { ids, px, rows, h: rows.length * px * 1.16 };
  });
}
function lineArrive(k) {                                  // moment line k becomes the current line
  if (!k) return -9; const a = WD[P._cardL[k].ids[0]].s, z = WD[P._cardL[k - 1].ids.at(-1)].e;
  return Math.max(Math.min(z, a - 0.12), a - 0.5);
}
function drawCard(t) {
  const [c, x] = B.card, L = P._cardL; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, CW, CH);
  x.save(); x.beginPath(); x.roundRect(2, 2, CW - 4, CH - 4, 46); x.clip();
  const [sm, sx] = B.small; sx.drawImage(B.wall[0], (W - CW) / 2, (H - CH) / 2, CW, CH, 0, 0, sm.width, sm.height);
  x.imageSmoothingQuality = 'high'; x.filter = 'blur(16px)'; x.drawImage(sm, -40, -40, CW + 80, CH + 80); x.filter = 'none';
  let q = x.createLinearGradient(0, 0, CW, CH); q.addColorStop(0, 'rgba(150,22,34,.62)'); q.addColorStop(.5, 'rgba(74,6,14,.70)'); q.addColorStop(1, 'rgba(34,2,7,.82)');
  x.fillStyle = q; x.fillRect(0, 0, CW, CH);
  q = x.createRadialGradient(220, 0, 0, 220, 0, 900); q.addColorStop(0, 'rgba(255,150,150,.17)'); q.addColorStop(1, 'rgba(255,120,120,0)'); x.fillStyle = q; x.fillRect(0, 0, CW, CH);
  // cover, title, artists, progress
  const A = 430, ax = 80, ay = 92;
  x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 50; x.shadowOffsetY = 20; x.fillStyle = '#200'; x.beginPath(); x.roundRect(ax, ay, A, A, 22); x.fill(); x.restore();
  x.save(); x.beginPath(); x.roundRect(ax, ay, A, A, 22); x.clip();
  const r = Math.max(A / cover.width, A / cover.height); x.drawImage(cover, ax + (A - cover.width * r) / 2, ay + (A - cover.height * r) / 2, cover.width * r, cover.height * r); x.restore();
  const fitT = (s, wt, px, y, col) => { x.font = font(wt, px); const w = x.measureText(s).width; if (w > A) x.font = font(wt, px * A / w); x.fillStyle = col; x.fillText(s, ax, y); };
  fitT(P.title, 800, 42, ay + A + 64, '#fff'); fitT(P.artists, 500, 28, ay + A + 106, 'rgba(255,214,214,.72)');
  x.fillStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.roundRect(ax, ay + A + 134, A, 6, 3); x.fill();
  x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.roundRect(ax, ay + A + 134, Math.max(6, A * clamp(t / P.duration)), 6, 3); x.fill();
  // lyrics
  let pos = 0; const move = L.map((_, k) => k ? smooth(prog(t, lineArrive(k), lineArrive(k) + 0.45)) : 0); for (let k = 1; k < L.length; k++) pos += move[k];
  const tops = []; let y = 0; for (const l of L) { tops.push(y); y += l.h + 54; }
  const i0 = Math.floor(pos), scroll = mix(tops[i0], tops[Math.min(i0 + 1, L.length - 1)], pos - i0);
  L.forEach((l, k) => {
    const d = k - pos; if (d < -1.3 || d > 2.3) return;
    const near = 1 - clamp(Math.abs(d)), al = d < 0 ? clamp(1 + d * 1.15) : mix(0.5 - 0.2 * clamp(d - 1), 1, near), bl = d < 0 ? -d * 6 : clamp(d, 0, 2) * 5;
    x.save(); x.globalAlpha = al; if (bl > 0.3) x.filter = `blur(${bl.toFixed(2)}px)`; x.font = font(800, l.px); x.textBaseline = 'alphabetic';
    l.rows.forEach((row, ri) => row.forEach(o => {
      const w = WD[o.i], p = prog(t, w.s, w.e), X = LX + o.x, Y = 236 + tops[k] - scroll + ri * l.px * 1.16 + l.px * 0.8, dim = 'rgba(255,205,208,.36)';
      if (p <= 0) x.fillStyle = dim; else if (p >= 1) x.fillStyle = '#fff';
      else { const e = 0.16, a = p * (1 + e) - e, f = x.createLinearGradient(X, 0, X + o.w, 0); f.addColorStop(clamp(a), '#fff'); f.addColorStop(clamp(a + e), dim); x.fillStyle = f; }
      x.fillText(w.w, X, Y - 3 * Math.sin(Math.PI * p));
    })); x.restore();
  });
  // shine on each line change
  for (let k = 0; k < L.length; k++) {
    const p = prog(t, k ? lineArrive(k) : 0.5, (k ? lineArrive(k) : 0.5) + 0.95); if (p <= 0 || p >= 1) continue;
    const X = mix(-500, CW + 300, smooth(p)); x.save(); x.globalCompositeOperation = 'screen'; x.transform(1, 0, -0.35, 1, 130, 0);
    q = x.createLinearGradient(X, 0, X + 300, 0); q.addColorStop(0, 'rgba(255,190,190,0)'); q.addColorStop(.5, 'rgba(255,205,205,.26)'); q.addColorStop(1, 'rgba(255,190,190,0)'); x.fillStyle = q; x.fillRect(X, 0, 300, CH); x.restore();
  }
  x.restore();
  q = x.createLinearGradient(0, 0, CW, CH); q.addColorStop(0, 'rgba(255,220,220,.75)'); q.addColorStop(.4, 'rgba(255,140,140,.14)'); q.addColorStop(1, 'rgba(255,170,170,.38)');
  x.strokeStyle = q; x.lineWidth = 2.5; x.beginPath(); x.roundRect(2, 2, CW - 4, CH - 4, 46); x.stroke();
  // A turn about the vertical axis keeps vertical lines vertical, so one-pixel columns give true perspective.
  const th = LOOK.tilt * Math.cos(t * 0.33), F = 2600, [f, z] = B.flat; z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, W, H);
  const cs = Math.cos(th), sn = Math.sin(th), inv = X => X * F / (F * cs - X * sn), pr = X => X * cs * F / (F + X * sn);
  for (let X = Math.ceil(pr(-CW / 2)); X < pr(CW / 2) - 1; X++) {
    const a = inv(X) + CW / 2, b = inv(X + 1) + CW / 2, s = F / (F + inv(X + .5) * sn);
    z.drawImage(c, clamp(a, 0, CW - 1), 0, Math.min(b - a, CW - clamp(a, 0, CW - 1)), CH, W / 2 + X, H / 2 - CH * s / 2, 1, CH * s);
  }
  const [o, v] = B.tilt; v.setTransform(1, 0, 0, 1, 0, 0); v.clearRect(0, 0, W, H); v.translate(W / 2, H / 2 + 8 * Math.sin(t * 0.7)); v.rotate(LOOK.roll);
  const inn = outC(prog(t, 0, 0.9)); v.scale(mix(.94, 1, inn), mix(.94, 1, inn)); v.drawImage(f, -W / 2, -H / 2); return o;
}
const HIT = [1090, 500];
function buildShards() {                                   // jittered rings and spokes around the hit point
  const R = rng(77), K = 20, rad = [0, 70, 165, 300, 480, 720, 1400], pt = rad.map((r, j) => Array.from({ length: K }, (_, k) => {
    const a = (k + (R() - .5) * 0.62 + (j % 2) * .4) / K * TAU, q = r * (1 + (R() - .5) * 0.28); return [HIT[0] + Math.cos(a) * q, HIT[1] + Math.sin(a) * q]; }));
  const out = [];
  for (let j = 0; j < rad.length - 1; j++) for (let k = 0; k < K; k++) {
    const n = (k + 1) % K, q = [pt[j][k], pt[j + 1][k], pt[j + 1][n], pt[j][n]], tri = j ? (R() < .5 ? [[q[0], q[1], q[2]], [q[0], q[2], q[3]]] : [[q[0], q[1], q[3]], [q[1], q[2], q[3]]]) : [[q[0], q[1], q[2]]];
    for (const p of tri) { const cx = (p[0][0] + p[1][0] + p[2][0]) / 3, cy = (p[0][1] + p[1][1] + p[2][1]) / 3;
      if (cx > 130 && cx < 1790 && cy > 60 && cy < 1020) out.push({ p, cx, cy, d: Math.hypot(cx - HIT[0], cy - HIT[1]), v: .6 + R() * 1.5, a: (R() - .5) * 4, b: (R() - .5) * 7, r: R() }); }
  }
  return out.sort((a, b) => a.v - b.v);
}
const triPath = (x, p) => { x.beginPath(); x.moveTo(...p[0]); x.lineTo(...p[1]); x.lineTo(...p[2]); x.closePath(); };
function drawCracks(layer, p) {                            // onto the card only
  const [c, x] = B.fx; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); x.lineCap = 'round';
  const reach = 1250 * p * p + 60 * Math.min(1, p * 8);
  for (const s of shards) for (let e = 0; e < 3; e++) {
    const a = s.p[e], b = s.p[(e + 1) % 3]; if (hash(Math.round(a[0] + b[0]) + Math.round(a[1] + b[1]) * 31) < .3) continue;
    let A = a, Z = b, da = Math.hypot(a[0] - HIT[0], a[1] - HIT[1]), dz = Math.hypot(b[0] - HIT[0], b[1] - HIT[1]); if (da > dz) [A, Z, da, dz] = [b, a, dz, da];
    if (da > reach) continue; const f = clamp((reach - da) / Math.max(30, dz - da)), X = mix(A[0], Z[0], f), Y = mix(A[1], Z[1], f);
    x.strokeStyle = 'rgba(255,110,120,.20)'; x.lineWidth = 6; x.beginPath(); x.moveTo(...A); x.lineTo(X, Y); x.stroke();
    x.strokeStyle = 'rgba(255,240,240,.85)'; x.lineWidth = 1.3; x.stroke();
  }
  x.globalCompositeOperation = 'destination-in'; x.drawImage(layer, 0, 0); x.globalCompositeOperation = 'source-over'; g.drawImage(c, 0, 0);
}
function drawShatter(layer, u) {                           // u seconds since the break
  for (const s of shards) {
    const k = Math.max(0, u - s.d / 9000), z = 1 + s.v * (k * 2.2 + k * k * 9), al = 1 - smooth(prog(k, .45, 1.05)); if (al <= 0) continue;
    const dx = (s.cx - W / 2) * (z - 1) * .9 + (s.cx - HIT[0]) * k * 1.4, dy = (s.cy - H / 2) * (z - 1) * .9 + (s.cy - HIT[1]) * k * 1.4 + 260 * k * k;
    const fl = Math.cos(s.b * k); g.save(); g.globalAlpha = al; g.translate(s.cx + dx, s.cy + dy); g.rotate(s.a * k); g.scale(z * (Math.abs(fl) < .08 ? .08 : fl), z); g.translate(-s.cx, -s.cy);
    triPath(g, s.p); g.save(); g.clip(); g.drawImage(layer, 0, 0); g.fillStyle = `rgba(255,170,175,${(.05 + .3 * s.r * Math.abs(Math.sin(s.b * k))).toFixed(3)})`; g.fillRect(0, 0, W, H); g.restore();
    g.strokeStyle = 'rgba(255,225,225,.7)'; g.lineWidth = 1.4 / z; g.stroke(); g.restore();
  }
}
function bloom(a, x = HIT[0], y = HIT[1]) {
  if (a <= 0) return; g.save(); g.globalCompositeOperation = 'screen'; const q = g.createRadialGradient(x, y, 0, x, y, 1500);
  q.addColorStop(0, `rgba(255,120,100,${a})`); q.addColorStop(.25, `rgba(255,30,40,${a * .85})`); q.addColorStop(1, `rgba(120,0,10,${a * .22})`); g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore();
}

// ---------- part 2: clips ------------------------------------------------------------
function alive(t, sh, seed) {
  const [X, Y, w, h] = sh.sky || [0, 0, W, H * .7], fx = sh.alive || []; g.save(); g.globalCompositeOperation = 'screen';
  if (fx.includes('drift')) for (let k = 0; k < 3; k++) {
    const cx = W * (.5 + .55 * Math.sin(t * .13 + k * 2.1)), cy = H * (.4 + .3 * Math.cos(t * .17 + k * 1.7)), q = g.createRadialGradient(cx, cy, 0, cx, cy, 760);
    q.addColorStop(0, sh.light || 'rgba(255,120,100,.17)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  }
  if (fx.includes('stars')) { const R = rng(seed + 5); for (let k = 0; k < 230; k++) {
    const x = X + R() * w, y = Y + R() * h, r = .6 + R() ** 4 * 2.8, sp = 1.2 + R() * 4, ph = R() * TAU, a = (.25 + .75 * (.5 + .5 * Math.sin(t * sp + ph)) ** 2) * (.4 + .6 * R());
    g.globalAlpha = a; g.fillStyle = '#fff1ea'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    if (r > 2) { g.globalAlpha = a * .5; g.fillRect(x - r * 5, y - .5, r * 10, 1); g.fillRect(x - .5, y - r * 5, 1, r * 10); g.globalAlpha = a * .3; g.beginPath(); g.arc(x, y, r * 3, 0, TAU); g.fill(); }
  } }
  if (fx.includes('shooting')) for (let k = 0; ; k++) {
    const at = sh.start + .7 + k * 2.6 + hash(seed + k) * 1.1; if (at > t) break; const p = (t - at) / .75; if (p >= 1) continue;
    const x0 = X + w * (.15 + .7 * hash(seed + k + 50)), y0 = Y + h * .55 * hash(seed + k + 90), dir = hash(seed + k + 7) < .5 ? -1 : 1, D = 620 * outC(p), T = 260 * Math.sin(Math.PI * p), c = .92, s = .39;
    const hx = x0 + dir * c * D, hy = y0 + s * D, tx = hx - dir * c * T, ty = hy - s * T, q = g.createLinearGradient(tx, ty, hx, hy); q.addColorStop(0, 'rgba(255,200,180,0)'); q.addColorStop(1, 'rgba(255,255,255,.95)');
    g.globalAlpha = 1 - p ** 3; g.strokeStyle = q; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx, ty); g.lineTo(hx, hy); g.stroke();
  }
  g.restore();
}
function phraseGeo(ph) {
  if (ph._g) return ph._g; const [X, Y, w, h] = ph.box, al = ph.align || 'center', rows = [];
  for (const r of ph.rows) rows.push({ st: r.style, ...(r.style === 'small' ? fitRow(r.words, 500, 38, w, LOOK.sans, up, .38, .5)
    : r.style === 'big' ? fitRow(r.words, 800, 210, w, LOOK.sans, up, -.03, .26) : fitRow(r.words, 400, joined(r.words) ? 170 : 290, w * .9, LOOK.script, i => WD[i].w, 0, .25)) });
  const hh = r => r.px * (r.st === 'small' ? 1.75 : r.st === 'big' ? (r.tall ? 1.2 : .92) : r.tall ? 1.3 : .86);
  const tot = rows.reduce((a, r) => a + hh(r), 0), k = Math.min(1, h / tot); let y = Y + (h - tot * k) * (ph.valign ?? .5);
  for (const r of rows) { r.k = k; const rw = r.w * k; r.x = al === 'left' ? X : al === 'right' ? X + w - rw : X + (w - rw) / 2; r.y = y + hh(r) * k * (r.st === 'small' ? .62 : r.st === 'big' ? (r.tall ? .78 : .85) : r.tall ? .76 : .72); y += hh(r) * k; }
  return ph._g = { rows, k };
}
function drawPhrase(t, ph, end) {
  const ids = ph.rows.flatMap(r => r.words), first = Math.min(...ids.map(i => WD[i].s)), last = Math.max(...ids.map(i => WD[i].e)), off = Math.min(end, Math.max(last, end - .28));
  if (t < first - .1 || t >= end) return; const { rows } = phraseGeo(ph), fade = end - off > .03 ? 1 - prog(t, off, end) : 1;
  const [X, Y, w, h] = ph.box, dark = ph.ink === 'dark';
  if (ph.scrim !== 0) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1), a = (ph.scrim ?? .26) * fade * prog(t, first - .1, first + .3), col = dark ? '255,250,245' : '0,0,0'; q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.save(); g.translate(X + w / 2, Y + h / 2); g.scale(w * .72, h * .85); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
  for (const r of rows) for (const o of r.it) {
    const wd = WD[o.i], px = r.px * r.k, x = r.x + o.x * r.k; if (t < wd.s) continue;
    g.save(); g.globalAlpha = fade; g.textBaseline = 'alphabetic';
    if (r.st === 'script') {
      const [c, q] = B.fx, p = clamp((t - wd.s) / Math.max(.4, Math.min(1.1, wd.e - wd.s))), m = px * .5, ww = o.w * r.k; q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H);
      q.save(); q.shadowColor = 'rgba(0,0,0,.45)'; q.shadowBlur = 16; q.font = font(400, px, LOOK.script); q.letterSpacing = '0px'; q.fillStyle = q.strokeStyle = ph.scriptColor || LOOK.red; q.lineWidth = px * .008; q.fillText(o.s, x, r.y); q.shadowBlur = 0; q.strokeText(o.s, x, r.y); q.restore();
      if (p < 1) { const e = mix(x - m, x + ww + m * 1.3, p), sl = px * .35, f = q.createLinearGradient(e - px * .16, r.y, e, r.y + sl * .4); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'destination-in'; q.fillStyle = f; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'source-over'; }
      g.drawImage(c, 0, 0);
    } else {
      const p = outC(prog(t, wd.s, wd.s + (r.st === 'big' ? .3 : .22))); g.globalAlpha *= p; const b = (1 - p) * (r.st === 'big' ? 12 : 5); if (b > .3) g.filter = `blur(${b.toFixed(2)}px)`;
      g.font = font(r.st === 'big' ? 800 : 500, px); g.letterSpacing = r.track * px + 'px'; g.shadowColor = dark ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.4)'; g.shadowBlur = 18; g.fillStyle = dark ? '#1a0608' : '#fff';
      g.fillText(o.s, x, r.y + (1 - p) * px * .22);
    }
    g.restore();
  }
}
function transition(t, at, kind) {
  const u = t - at; if (kind === 'flash') { const a = u < 0 ? .5 * prog(u, -.08, 0) : .6 * (1 - outC(prog(u, 0, .42))); if (a > .004) { g.fillStyle = `rgba(255,250,246,${a})`; g.fillRect(0, 0, W, H); } }
  if (kind === 'fade') { const a = 1 - smooth(clamp(Math.abs(u) / .42)); if (a > 0) { g.fillStyle = `rgba(8,1,2,${a})`; g.fillRect(0, 0, W, H); } }
  if (kind === 'burn') { const a = u < 0 ? smooth(prog(u, -.3, 0)) : 1 - smooth(prog(u, 0, .5)); if (a <= 0) return; g.save(); g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 6; k++) { const x = W * (-.1 + 1.2 * hash(k + 3) + u * .5), y = H * hash(k + 31), r = 380 + 520 * hash(k + 60), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,${70 + 70 * hash(k) | 0},30,${.8 * a})`); q.addColorStop(.5, `rgba(215,12,20,${.45 * a})`); q.addColorStop(1, 'rgba(120,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); } g.restore(); }
}
async function drawShot(t, sh, n) {
  g.drawImage(await media(sh, t, sh.start, sh.end), 0, 0); if (sh.alive) alive(t, sh, 100 + n * 17);
  sh.phrases.forEach((ph, k) => drawPhrase(t, ph, k + 1 < sh.phrases.length ? Math.min(...sh.phrases[k + 1].rows.flatMap(r => r.words).map(i => WD[i].s)) : sh.end));
}

// ---------- key line ------------------------------------------------------------------
function buildKey() {
  const rows = P.key.rows.map(ids => fitRow(ids, 900, 640, 1760, LOOK.sans, up, -.045, .2)), tot = rows.reduce((a, r) => a + r.px * .8, 0), k = Math.min(1, 940 / tot);
  let y = (H - tot * k) / 2; for (const r of rows) { r.k = k; r.x = (W - r.w * k) / 2; r.y = y + r.px * k * .755; y += r.px * k * .8; }
  // Grow from the middle of the thickest stroke, or the zoom would end on black.
  const w = 480, h = 270, [c, x] = mk(w, h); x.scale(w / W, h / H); x.fillStyle = '#fff'; keyText(x, rows, () => 1);
  const d = x.getImageData(0, 0, w, h).data, D = new Float32Array(w * h); for (let i = 0; i < w * h; i++) D[i] = d[i * 4 + 3] > 200 ? 1e4 : 0;
  for (let j = 1; j < h; j++) for (let i = 1; i < w - 1; i++) { const o = j * w + i; D[o] = Math.min(D[o], D[o - 1] + 1, D[o - w] + 1, D[o - w - 1] + 1.41, D[o - w + 1] + 1.41); }
  for (let j = h - 2; j >= 0; j--) for (let i = w - 2; i > 0; i--) { const o = j * w + i; D[o] = Math.min(D[o], D[o + 1] + 1, D[o + w] + 1, D[o + w + 1] + 1.41, D[o + w - 1] + 1.41); }
  let best = -1, bx = 0, by = 0; for (let o = 0; o < w * h; o++) { const i = o % w, j = o / w | 0, v = D[o] - Math.hypot(i - w / 2, j - h / 2) * .02; if (D[o] > 0 && v > best) { best = v; bx = i; by = j; } }
  const m = W / w; return { rows, ax: bx * m, ay: by * m, S: 2300 / Math.max(3, (D[by * w + bx] - 1.5) * m) };
}
function keyText(x, rows, a) {
  for (const r of rows) { x.font = font(900, r.px * r.k); x.letterSpacing = r.track * r.px * r.k + 'px'; x.textBaseline = 'alphabetic'; for (const o of r.it) { const v = a(o.i); if (v > 0) { x.globalAlpha = v; x.fillText(o.s, r.x + o.x * r.k, r.y); } } } x.globalAlpha = 1; x.letterSpacing = '0px';
}
async function drawKey(t) {
  const K = P.key, G = keyGeo, ids = K.rows.flat(), last = WD[ids.at(-1)], from = Math.min(Math.max(last.s + .3, last.e), K.end - .9), p = prog(t, from, K.end - .12);
  g.drawImage(await media(K, t, K.start, K.end), 0, 0); if (p >= 1) return;
  const [c, x] = B.fx; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'destination-out';
  const s = (1 + .035 * prog(t, K.start, from)) * Math.exp(Math.log(G.S) * p ** 1.7), sh = smooth(p);
  x.translate(mix(G.ax, W / 2, sh), mix(G.ay, H / 2, sh)); x.scale(s, s); x.translate(-G.ax, -G.ay); keyText(x, G.rows, i => prog(t, WD[i].s - .02, WD[i].s + .1)); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; g.drawImage(c, 0, 0);
}

// ---------- part 3: neon and water ------------------------------------------------------
function neonGeo(ids) { const r = fitRow(ids, 800, 230, 1560, LOOK.sans, i => WD[i].w, -.01, .3); r.x = (W - r.w) / 2; r.sp = r.it.map(o => {
  const m = 130, [c, x] = mk(o.w + m * 2, r.px * 1.4 + m * 2); x.font = font(800, r.px); x.letterSpacing = r.track * r.px + 'px'; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; const X = m, Y = m + r.px;
  x.shadowColor = LOOK.pink; x.strokeStyle = LOOK.pink; for (const b of [110, 60, 24]) { x.shadowBlur = b; x.lineWidth = r.px * .045; x.strokeText(o.s, X, Y); } x.shadowBlur = 10; x.fillStyle = LOOK.pinkCore; x.fillText(o.s, X, Y);
  const [d, z] = mk(c.width, c.height); z.font = x.font; z.letterSpacing = x.letterSpacing; z.lineWidth = 3; z.strokeStyle = LOOK.dimEdge; z.fillStyle = LOOK.dimFill; z.fillText(o.s, X, Y); z.strokeText(o.s, X, Y); return { c, d, m, X, Y }; }); return r; }
function flick(i, u) { if (u < 0) return 0; if (u < .24) return hash(i * 97 + Math.floor(u * 30)) < .35 + u * 2.4 ? 1 : .12; return .94 + .06 * Math.sin(u * 9 + i) - (hash(i * 31 + Math.floor(u * 15)) < .012 ? .5 : 0); }
async function drawNeon(tt) {
  const N = P.neon, F = LOOK.floor, lastW = WD[N.phrases.at(-1).at(-1)], hold = Math.min(P.duration - .4, Math.max(lastW.s + 1.0, Math.min(lastW.e, lastW.s + 2.5))), t = Math.min(tt, hold);   // hold the last picture
  const k = N.clips.findLastIndex(c => t >= c.start), c = N.clips[Math.max(0, k)], cEnd = k + 1 < N.clips.length ? N.clips[k + 1].start : N.end, [b, x] = B.bg;
  const duo = async (cl, s, e, a) => { const m = await media(cl, t, s, e); x.globalCompositeOperation = 'source-over'; x.globalAlpha = a; x.filter = `grayscale(${LOOK.natural ? 0 : 1}) contrast(${LOOK.natural ? 1 : 1.12}) brightness(${LOOK.neonLight})`; x.drawImage(m, 0, 0); x.filter = 'none'; };
  await duo(c, c.start, cEnd, 1); if (k + 1 < N.clips.length && t > cEnd - .5) await duo(N.clips[k + 1], cEnd, N.clips[k + 2]?.start ?? N.end, prog(t, cEnd - .5, cEnd));
  x.globalAlpha = 1; if (!LOOK.natural) { x.globalCompositeOperation = 'multiply'; x.fillStyle = LOOK.tint; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighten'; x.fillStyle = LOOK.plum; x.fillRect(0, 0, W, H); } x.globalCompositeOperation = 'source-over';
  let q = x.createLinearGradient(0, 0, 0, H); q.addColorStop(0, `rgba(${LOOK.shade},${LOOK.natural ? 0 : .18})`); q.addColorStop(.45, `rgba(${LOOK.shade},${LOOK.natural ? .06 : .38})`); q.addColorStop(F / H, `rgba(${LOOK.shade},${LOOK.natural ? .6 : .82})`); q.addColorStop(1, `rgba(${LOOK.shade},.9)`); x.fillStyle = q; x.fillRect(0, 0, W, H);
  // words on their own layer, so the floor can mirror them
  const [l, y] = B.fx; y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-over'; y.globalAlpha = 1; y.clearRect(0, 0, W, H); const hits = [];
  N.phrases.forEach((ids, n) => {
    const nx = N.phrases[n + 1], nS = nx ? WD[nx[0]].s : 1e9, lw = WD[ids.at(-1)], fa = Math.max(lw.s + .24, Math.min(nS - .17, lw.e + .6)), G = N._g[n]; if (t < WD[ids[0]].s - .5 || t > (nx ? fa + .16 : 1e9)) return;
    const out = nx ? 1 - prog(t, fa, fa + .16) : 1;
    G.it.forEach((o, j) => { const s = WD[o.i].s, u = t - s, S = G.sp[j]; if (u < -.42) return;
      const drop = u < 0 ? -(F * .95) * (1 - prog(u, -.42, 0) ** 2) : -44 * Math.abs(Math.sin(u * 9)) * Math.exp(-u * 6.5), Y = F - 14 + drop, on = flick(o.i, u) * out;
      y.globalAlpha = out * clamp((u + .42) / .1); y.drawImage(S.d, G.x + o.x - S.X, Y - S.Y); y.globalAlpha = clamp(on); y.drawImage(S.c, G.x + o.x - S.X, Y - S.Y); y.globalAlpha = 1;
      if (u >= 0 && u < 1.7) hits.push({ x: G.x + o.x + o.w / 2, w: o.w, u, i: o.i }); });
  });
  g.drawImage(b, 0, 0);
  // floor
  g.save(); g.beginPath(); g.rect(0, F, W, H - F); g.clip(); g.fillStyle = `rgb(${LOOK.shade})`; g.fillRect(0, F, W, H - F);
  const wob = hits.reduce((a, h) => a + Math.exp(-h.u * 3), 0), layer = (src, al, amp) => { g.globalAlpha = al; for (let Y = F; Y < H; Y += 2) { const d = Y - F, sy = F - d * 1.25 - 3; if (sy < 0) break; g.drawImage(src, 0, sy, W, 3, amp * (d / 90 + .3) * (Math.sin(d * .11 - t * 4.2) + .4 * Math.sin(d * .23 + t * 6.1)) * (1 + wob * 1.6), Y, W, 2); } };
  const wv = LOOK.rain ? 1 : .22; layer(b, .5, 3 * wv); g.globalCompositeOperation = 'screen'; g.filter = 'none'; layer(l, .62, 3.4 * wv); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  q = g.createLinearGradient(0, F, 0, H); q.addColorStop(0, `rgba(${LOOK.wet},.12)`); q.addColorStop(.06, `rgba(${LOOK.shade},.06)`); q.addColorStop(1, `rgba(${LOOK.shade},.86)`); g.fillStyle = q; g.fillRect(0, F, W, H - F);
  const ring = (X, Y, r, a, lw) => { if (a <= 0 || r <= 0) return; g.strokeStyle = `rgba(${LOOK.wet},${a})`; g.lineWidth = lw; g.beginPath(); g.ellipse(X, Y, r, r * .2, 0, 0, TAU); g.stroke(); };
  if (LOOK.rain) for (const h of hits) for (let j = 0; j < 3; j++) { const u = h.u - j * .13; if (u > 0) ring(h.x, F + 26, h.w * .35 + 430 * outC(u / 1.7), .6 * (1 - u / 1.5) / (1 + j * .5), 2.6 - j * .6); }
  for (let j = 0; j < 26 * LOOK.rain; j++) { const per = .8 + hash(j) * .9, z = t / per + hash(j + 40), n = Math.floor(z), u = z - n; ring(W * hash(j * 53 + n * 7), F + 14 + (H - F - 20) * hash(j * 11 + n * 3), 34 * u, .26 * (1 - u), 1.2); } g.restore();
  g.drawImage(l, 0, 0);
  if (LOOK.rain) for (const h of hits) for (let j = 0; j < 22; j++) { const s = h.i * 100 + j, vx = (hash(s) - .5) * 620, vy = -(230 + 430 * hash(s + 1e4)), X = h.x + (hash(s + 2e4) - .5) * h.w * .9 + vx * h.u, Y = F + 10 + vy * h.u + 1250 * h.u * h.u; if (Y > F + 34 || h.u > 1.1) continue; const r = 1.4 + 3 * hash(s + 3e4); g.fillStyle = `rgba(${LOOK.wet},.85)`; g.beginPath(); g.ellipse(X, Y, r, r * 1.5, 0, 0, TAU); g.fill(); }
  // rain, then drops on the lens
  g.lineCap = 'round'; for (let j = 0; j < 170 * LOOK.rain; j++) { const z = .5 + hash(j + 500), len = (26 + 34 * z) * (LOOK.rain > 1 ? 1.9 : 1), sp = 1150 * z * (LOOK.rain > 1 ? 1.5 : 1), y0 = (hash(j + 900) * 1400 + t * sp) % 1300 - 100, X = (hash(j + 700) * 2100 - y0 * .06); g.strokeStyle = `rgba(${LOOK.wet},${(.07 + .13 * hash(j + 300)) * (LOOK.rain > 1 ? 1.5 : 1)})`; g.lineWidth = .8 + z * .7; g.beginPath(); g.moveTo(X, y0); g.lineTo(X - len * .06, y0 + len); g.stroke(); }
  if (LOOK.rain) for (let j = 0; j < 16; j++) { const r = 7 + 17 * hash(j + 1200) ** 2, X = W * hash(j + 1300), sl = j % 4 ? 0 : (t * (9 + 14 * hash(j))) % 420, Y = (H * hash(j + 1400) + sl) % H; g.save(); g.beginPath(); g.ellipse(X, Y, r, r * 1.18, 0, 0, TAU); g.clip(); g.translate(X, Y); g.scale(-1, -1); g.globalAlpha = .9; g.drawImage(b, clamp(X - r * 7, 0, W - r * 14), clamp(Y * .6 - r * 7, 0, H - r * 14), r * 14, r * 14, -r * 1.2, -r * 1.2, r * 2.4, r * 2.4); g.restore();
    const q = g.createRadialGradient(X - r * .35, Y - r * .45, 0, X, Y, r * 1.2); q.addColorStop(0, 'rgba(255,240,248,.7)'); q.addColorStop(.25, `rgba(${LOOK.wet},.1)`); q.addColorStop(.8, `rgba(${LOOK.wet},.05)`); q.addColorStop(1, `rgba(${LOOK.shade},.4)`); g.fillStyle = q; g.beginPath(); g.ellipse(X, Y, r, r * 1.18, 0, 0, TAU); g.fill(); }
}

// ---------- frame ----------------------------------------------------------------------
async function drawFrame(n) {
  const t = n / P.fps, cEnd = P.card.end; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const seq = P._seq, k = seq.findLastIndex(s => t >= s.start), cur = seq[Math.max(0, k)];
  if (cur.type === 'card') { g.drawImage(drawWall(t), 0, 0); const l = drawCard(t), p = prog(t, cEnd - P.card.crack, cEnd); g.save(); g.shadowColor = 'rgba(0,0,0,.65)'; g.shadowBlur = 70; g.shadowOffsetY = 34; if (p > 0) { const j = p > .55 ? 3 * p : 0; g.translate(j * Math.sin(n * 2.3), j * Math.cos(n * 3.1)); } g.drawImage(l, 0, 0); g.restore(); if (p > 0) { drawCracks(l, p); bloom(.28 * p ** 3); } }
  if (cur.type === 'shot') await drawShot(t, cur, k); if (cur.type === 'key') await drawKey(t); if (cur.type === 'neon') { const pl = P.neon.plain; if (pl) await drawShot(t, pl[Math.max(0, pl.findLastIndex(s => t >= s.start))], 50); else await drawNeon(t); }
  for (const s of [...seq, ...(P.neon.plain || [])]) if (s.in && s.in !== 'cut' && s.start > cEnd + .01 && Math.abs(t - s.start) < .6) transition(t, s.start, s.in);
  const u = t - cEnd; if (u >= 0 && u < 1.4) { drawWall(cEnd - .001); const w = 1 - smooth(prog(u, 0, .35)); if (w > 0) { g.globalAlpha = w; g.drawImage(B.wall[0], 0, 0); g.globalAlpha = 1; } drawShatter(drawCard(cEnd - .001), u); bloom(u < .08 ? mix(.28, .85, u / .08) : .85 * (1 - outC(prog(u, .08, 1.0)))); }
  // vignette, grain, fades
  const v = g.createRadialGradient(W / 2, H / 2, 480, W / 2, H / 2, 1180); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${LOOK.vignette})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = LOOK.grain; const ox = hash(n) * 512 | 0, oy = hash(n + 9e5) * 512 | 0; for (let X = -ox; X < W; X += 512) for (let Y = -oy; Y < H; Y += 512) g.drawImage(noise, X, Y); g.restore();
  const f = Math.min(prog(t, 0, .45), 1 - prog(t, P.duration - P.fadeOut, P.duration - 1.5 / P.fps)); if (f < 1) { g.fillStyle = `rgba(0,0,0,${1 - f})`; g.fillRect(0, 0, W, H); }
}
window.ready = (async () => {
  P = await (await fetch('/plan.json')).json(); const A = await (await fetch('/words.json')).json(); WD = A.words; P.fps ||= 30; P.duration ||= A.duration; P.card.crack ||= .9; P.fadeOut ||= 1.6; Object.assign(LOOK, P.look || {});
  const all = P.title + P.artists + WD.map(w => w.w + w.w.toUpperCase()).join(' '); for (const f of ['500 40px Inter', '800 40px Inter', '900 40px Inter', '400 40px "Great Vibes"', '800 40px "Extra Sans"']) await document.fonts.load(f, all);
  for (const f of ['800 40px Inter', '400 40px "Great Vibes"']) if (!document.fonts.check(f)) throw Error('font not loaded: ' + f);
  B = Object.fromEntries(['media', 'wall', 'flat', 'tilt', 'fx', 'bg'].map(k => [k, mk(W, H)])); B.card = mk(CW, CH); B.small = mk(CW / 8, CH / 8); B.fire = mk(480, 270);
  const [nc, nx] = mk(512, 512), d = nx.createImageData(512, 512), R = rng(4242); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 255 * clamp(.5 + (R() + R() - 1) * .75); d.data[i + 3] = 255; } nx.putImageData(d, 0, 0); noise = nc;
  P._card = P.card.lines.map(l => WD.filter(w => w.line === l).map(w => w.i)); cover = await img(P.cover); P._cardL = buildCardLines(); wall = buildWall(); shards = buildShards();
  P._seq = [{ type: 'card', start: 0 }, ...P.shots.map(s => Object.assign(s, { type: 'shot' })), Object.assign(P.key, { type: 'key' }), Object.assign(P.neon, { type: 'neon' })].sort((a, b) => a.start - b.start); keyGeo = buildKey(); P.neon._g = P.neon.phrases.map(neonGeo);
})();
window.grab = async (n, type, q) => { await drawFrame(n); const b = await new Promise(r => cv.toBlob(r, type, q)); const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
