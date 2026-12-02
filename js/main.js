// Mobile menu toggle
const toggle = document.querySelector(".nav-toggle");
const links = document.querySelector(".nav-links");

if (toggle && links) {
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
  // Close menu after clicking a link
  links.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => links.classList.remove("open"))
  );
}

// Current year in footer
const year = document.getElementById("year");
if (year) year.textContent = new Date().getFullYear();

// Split a heading's text into <span class="w"> pieces (words, or characters
// in Japanese) so CSS can bring them in one by one. Returns how many.
function splitWords(el, mask) {
  const ja = document.documentElement.lang === "ja";
  let i = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) return walk(child);
      if (child.nodeType !== Node.TEXT_NODE || !child.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      const parts = ja ? [...child.textContent] : child.textContent.split(/(\s+)/);
      parts.forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(part));
        const w = document.createElement("span");
        w.className = "w";
        w.style.setProperty("--i", i++);
        w.textContent = part;
        if (mask) {             // a clipping box, so the word rises out of a line
          const m = document.createElement("span");
          m.className = "m";
          m.appendChild(w);
          frag.appendChild(m);
        } else frag.appendChild(w);
      });
      child.replaceWith(frag);
    });
  };
  walk(el);
  return i;
}

// Hero headline: words come in, then the highlighted word gets its marker.
function animateHeadline() {
  const h1 = document.querySelector(".hero h1");
  if (!h1) return;
  const i = splitWords(h1, h1.closest(".hero-head"));
  const step = 70, start = 250, dur = 900;
  const done = start + (i - 1) * step + dur;
  const hero = document.querySelector(".hero");
  hero.style.setProperty("--mark-delay", done - 250 + "ms");
  hero.style.setProperty("--after", done + 150 + "ms");
}

// Section headings: words rise in when the heading scrolls into view; the
// small label above and the line below fade in with it.
const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const headingWatch = "IntersectionObserver" in window && !calm
  ? new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      headingWatch.unobserve(e.target);
    }), { rootMargin: "0px 0px -12% 0px" })
  : null;

function animateHeadings() {
  document.querySelectorAll(".section h2").forEach((h2) => {
    const count = splitWords(h2);
    if (!headingWatch) return;
    const group = h2.closest(".container > div, .container") || h2.parentElement;
    group.classList.add("rise-group");
    group.style.setProperty("--words", count);
    const before = h2.previousElementSibling, after = h2.nextElementSibling;
    if (before && before.classList.contains("eyebrow")) before.classList.add("rise-before");
    if (after && after.matches("p")) after.classList.add("rise-after");
    if (!group.classList.contains("in")) headingWatch.observe(group);
  });
}

// Sample website cards: each one flies in and lands when it scrolls into
// view. Cards side by side in the same row take turns; a card's tilt
// depends on whether it sits on the left, middle or right.
const cardGrid = document.querySelector("#work .grid");
if (cardGrid && headingWatch) {
  const cards = [...cardGrid.querySelectorAll(".work-card")];
  const place = () => {
    const tops = cards.map((c) => c.offsetTop);
    cards.forEach((c, i) => {
      const row = cards.filter((o, j) => tops[j] === tops[i]);
      const col = row.indexOf(c);
      c.style.setProperty("--n", col);
      c.style.setProperty("--tilt", row.length === 1 ? "0deg" : (col - (row.length - 1) / 2) * 14 + "deg");
    });
  };
  place();
  const watch = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add("in");
    watch.unobserve(e.target);
  }), { rootMargin: "0px 0px -10% 0px" });
  cards.forEach((c) => watch.observe(c));
  document.documentElement.classList.add("anim-cards");
}

// Portfolio screenshots: each card shows its 3 design styles in turn.
// Cards start at different moments so they don't all change together,
// and only change while they're on screen.
document.querySelectorAll(".previews").forEach((box, n) => {
  const imgs = box.querySelectorAll("img"), chips = box.querySelectorAll(".style-chip");
  if (imgs.length < 2 || calm) return;
  let now = 0, onScreen = true;
  if ("IntersectionObserver" in window)
    new IntersectionObserver((e) => { onScreen = e[0].isIntersecting; }).observe(box);
  setTimeout(() => setInterval(() => {
    if (!onScreen || document.hidden) return;
    imgs[now].classList.remove("on"); if (chips[now]) chips[now].classList.remove("on");
    now = (now + 1) % imgs.length;
    imgs[now].classList.add("on"); if (chips[now]) chips[now].classList.add("on");
  }, 3200), n * 530);
});

if (headingWatch) document.documentElement.classList.add("anim-headings");
animateHeadline();
animateHeadings();
document.addEventListener("langchange", () => { animateHeadline(); animateHeadings(); });

// Price calculator: base site + extra pages + ticked extras = total.
// "Send this on LINE" opens LINE with the choices written out.
(function () {
  const calc = document.querySelector(".calc-form");
  if (!calc) return;
  const BASE = 30000, PAGE = 6000, MAX_PAGES = 15;
  let pages = 0;
  const yen = (n) => "¥" + n.toLocaleString("ja-JP");
  function update() {
    const ja = document.documentElement.lang === "ja";
    const ticked = [...calc.querySelectorAll("input[type=checkbox]:checked")];
    const total = BASE + pages * PAGE + ticked.reduce((t, c) => t + +c.value, 0);
    calc.querySelector("output[name=pages]").textContent = pages;
    calc.querySelector(".calc-sum").textContent = yen(total);
    const extras = ticked.map((c) => c.getAttribute(ja ? "data-label-ja" : "data-label-en"));
    const lines = ja
      ? ["こんにちは！見積もりを見ました。", "・ホームページ（1ページ）" + (pages ? "＋追加" + pages + "ページ" : "")]
          .concat(extras.map((e) => "・" + e)).concat(["目安：" + yen(total)])
      : ["Hi! I used your price calculator:", "- Website (1 page)" + (pages ? " + " + pages + " extra page" + (pages > 1 ? "s" : "") : "")]
          .concat(extras.map((e) => "- " + e)).concat(["Estimate: " + yen(total)]);
    calc.querySelector(".calc-send").setAttribute("href",
      "https://line.me/R/oaMessage/@709xqgza/?" + encodeURIComponent(lines.join("\n")));
  }
  calc.addEventListener("change", update);
  calc.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => {
    pages = Math.max(0, Math.min(MAX_PAGES, pages + +b.dataset.step));
    update();
  }));
  document.addEventListener("langchange", update);
  update();
})();

// Before/after slider: the range input moves the dividing line
document.querySelectorAll(".ba").forEach((ba) => {
  const range = ba.querySelector(".ba-range");
  const set = () => ba.style.setProperty("--pos", range.value + "%");
  range.addEventListener("input", () => { ba.classList.add("touched"); set(); });
  set();
  // A small hint: the line sweeps once when the slider first comes into view
  if (!calm && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((e) => {
      if (!e[0].isIntersecting) return;
      io.disconnect();
      if (ba.classList.contains("touched")) return;
      const steps = [50, 30, 70, 50];
      steps.forEach((v, i) => setTimeout(() => {
        if (ba.classList.contains("touched")) return;
        range.value = v; set();
      }, 400 + i * 500));
    }, { threshold: 0.6 });
    io.observe(ba);
  }
});

// Light / dark mode button (remembered on this device)
(function () {
  const btn = document.querySelector(".theme-toggle");
  if (!btn) return;
  const root = document.documentElement;
  const label = () => {
    const dark = root.getAttribute("data-theme") === "dark";
    btn.textContent = dark ? "☀️" : "🌙";
    btn.setAttribute("aria-pressed", dark ? "true" : "false");
  };
  btn.addEventListener("click", () => {
    const dark = root.getAttribute("data-theme") !== "dark";
    if (dark) root.setAttribute("data-theme", "dark"); else root.removeAttribute("data-theme");
    try { localStorage.setItem("safal-theme", dark ? "dark" : "light"); } catch (e) { /* private mode */ }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#0b0b0c" : "#ffffff");
    label();
  });
  label();
})();

/* Hero picture (right of the headline): sample sites slide in one after another,
   with a caption naming each. Stops when off screen or in a hidden tab. */
(function () {
  var box = document.querySelector(".hero-photo");
  if (!box) return;
  var imgs = box.querySelectorAll("img");
  var cap = box.querySelector(".hph-caption");
  var type = box.querySelector(".hph-type");
  var name = box.querySelector(".hph-name");
  var i = 0, timer = null, visible = true;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function label() {
    var ja = document.documentElement.lang === "ja";
    type.textContent = imgs[i].getAttribute(ja ? "data-type-ja" : "data-type-en");
    name.textContent = imgs[i].getAttribute("data-name");
  }
  var bar = box.querySelector(".hph-bar");
  function runBar() {
    if (!bar) return;
    bar.classList.remove("run"); void bar.offsetWidth; bar.classList.add("run");
  }
  function next() {
    var prev = imgs[i];
    imgs.forEach(function (im) { im.classList.remove("was", "first"); });
    prev.classList.remove("on"); prev.classList.add("was");
    i = (i + 1) % imgs.length;
    if (imgs[i].loading === "lazy") imgs[i].loading = "eager";
    imgs[i].classList.add("on");
    runBar();
    cap.classList.add("swap");
    setTimeout(function () { label(); cap.classList.remove("swap"); }, 500);
  }
  function start() { if (!timer && !calm && visible && !document.hidden) { timer = setInterval(next, 4200); runBar(); } }
  function stop() { clearInterval(timer); timer = null; if (bar) bar.classList.remove("run"); }

  label();
  document.addEventListener("langchange", label);
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; visible ? start() : stop(); }).observe(box);
  }
  setTimeout(start, 1500);
})();

/* Hero depth: the picture tilts toward the mouse (computers only), and the
   headline and picture move at different speeds while scrolling. */
(function () {
  var intro = document.querySelector(".hero-intro");
  var photo = document.querySelector(".hero-photo");
  var head = document.querySelector(".hero-head");
  if (!intro || !photo || calm) return;
  var pills = photo.querySelector(".hph-pills");
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    intro.addEventListener("pointermove", function (e) {
      var r = photo.getBoundingClientRect();
      var x = (e.clientX - (r.left + r.width / 2)) / r.width;   // -0.5 .. 0.5 near the picture
      var y = (e.clientY - (r.top + r.height / 2)) / r.height;
      x = Math.max(-0.7, Math.min(0.7, x)); y = Math.max(-0.7, Math.min(0.7, y));
      photo.style.setProperty("--ry", (x * 7).toFixed(2) + "deg");
      photo.style.setProperty("--rx", (-y * 5).toFixed(2) + "deg");
      pills.style.setProperty("--px", (x * 14).toFixed(1) + "px");
      pills.style.setProperty("--py", (y * 10).toFixed(1) + "px");
    });
    intro.addEventListener("pointerleave", function () {
      ["--rx", "--ry"].forEach(function (v) { photo.style.setProperty(v, "0deg"); });
      ["--px", "--py"].forEach(function (v) { pills.style.setProperty(v, "0px"); });
    });
  }
  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = Math.min(window.scrollY, 900);
    photo.style.setProperty("--sy", (y * 0.12).toFixed(1) + "px");
    head.style.setProperty("--ty", (y * -0.08).toFixed(1) + "px");
    head.style.setProperty("--to", Math.max(0.25, 1 - y / 900).toFixed(3));
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
})();

/* "Featured samples" heading: words rise out of a line, the rule draws across */
(function () {
  var fh = document.querySelector(".featured-head");
  if (!fh || calm || !("IntersectionObserver" in window)) return;
  var h2 = fh.querySelector("h2");
  function split() { h2.innerHTML = h2.textContent; splitWords(h2, true); }
  split();
  document.addEventListener("langchange", split);
  fh.classList.add("wait");
  var io = new IntersectionObserver(function (e) {
    if (!e[0].isIntersecting) return;
    fh.classList.add("in"); fh.classList.remove("wait"); io.disconnect();
  }, { rootMargin: "0px 0px -10% 0px" });
  io.observe(fh);
})();

/* Extra hero fun (computers get the mouse effects; everyone gets the word swap) */
(function () {
  if (calm) return;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // 1. The highlighted word keeps changing (English only; Japanese keeps ホームページ)
  var WORDS = ["customers", "bookings", "orders", "regulars"];
  var rotTimer = null;
  function setupWord() {
    clearInterval(rotTimer); rotTimer = null;
    var hl = document.querySelector(".hero-head .highlight");
    if (!hl || document.documentElement.lang === "ja") return;
    var w = hl.querySelector(".w");
    if (!w) return;
    var k = 0;
    setTimeout(function () {
      // keep the marker one size (the longest word) so the lines never jump
      var widest = 0;
      WORDS.forEach(function (word) {
        w.textContent = word;
        widest = Math.max(widest, hl.getBoundingClientRect().width);
      });
      w.textContent = WORDS[0];
      hl.classList.add("rot");
      hl.style.width = Math.ceil(widest) + "px";
      rotTimer = setInterval(function () {
        if (document.hidden) return;
        k = (k + 1) % WORDS.length;
        w.classList.add("out");
        setTimeout(function () {
          w.classList.remove("out"); w.classList.add("below");
          w.textContent = WORDS[k];
          void w.offsetWidth;
          requestAnimationFrame(function () { w.classList.remove("below"); });
        }, 450);
      }, 2800);
    }, 3200);   // after the marker has swept in
  }
  setupWord();
  document.addEventListener("langchange", function () { setTimeout(setupWord, 50); });

  if (!fine) return;

  // 2. Magnetic buttons
  document.querySelectorAll(".hero-head .btn, .hero-badge").forEach(function (b) {
    b.classList.add("magnetic");
    b.addEventListener("pointermove", function (e) {
      var r = b.getBoundingClientRect();
      var x = (e.clientX - r.left - r.width / 2) * 0.25, y = (e.clientY - r.top - r.height / 2) * 0.35;
      b.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    });
    b.addEventListener("pointerleave", function () { b.style.transform = ""; });
  });

  // 3. "View" cursor on the picture; clicking opens the sample shown
  var photo = document.querySelector(".hero-photo");
  if (!photo) return;
  var cur = photo.querySelector(".hph-cursor");
  photo.classList.add("clickable");
  photo.addEventListener("pointermove", function (e) {
    var r = photo.getBoundingClientRect();
    var over = e.target.closest(".hph-pill");
    photo.classList.toggle("hover", !over);
    cur.style.setProperty("--cx", (e.clientX - r.left) + "px");
    cur.style.setProperty("--cy", (e.clientY - r.top) + "px");
  });
  photo.addEventListener("pointerleave", function () { photo.classList.remove("hover"); });
  photo.addEventListener("click", function (e) {
    if (e.target.closest("a")) return;
    var on = photo.querySelector("img.on");
    if (on && on.dataset.href) window.open(on.dataset.href, "_blank", "noopener");
  });
})();

/* ===== Page-wide animations ===== */
(function () {
  var root = document.documentElement;
  // Opening curtain: let the hero start when it lifts
  if (root.classList.contains("intro")) {
    setTimeout(function () { root.classList.remove("intro"); }, 1900);
  }
  if (calm) return;

  // Scroll progress line
  var bar = document.querySelector(".scroll-progress");
  var ticking = false;
  function progress() {
    ticking = false;
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty("--p", max > 0 ? (scrollY / max).toFixed(4) : 0);
  }
  if (bar) addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(progress); } }, { passive: true });

  if (!("IntersectionObserver" in window)) return;
  var fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Cards fly in, staggered within their group
  var groups = [".card", ".price-card", ".step", ".faq", ".stat"];
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add("rv-in");
      io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  groups.forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (el) {
      if (el.closest(".hero")) return;
      var sibs = [].filter.call(el.parentElement.children, function (c) { return c.matches(sel); });
      var n = sibs.indexOf(el);
      el.style.setProperty("--d", n);
      el.style.setProperty("--rot", (n % 2 ? 1.5 : -1.5) + "deg");
      el.classList.add("rv");
      io.observe(el);
    });
  });

  // 3D tilt + light on cards (computers)
  if (fine) {
    document.querySelectorAll(".card, .price-card").forEach(function (c) {
      c.classList.add("tilt");
      c.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty("--ty", ((x - 0.5) * 10).toFixed(2) + "deg");
        c.style.setProperty("--tx", ((0.5 - y) * 8).toFixed(2) + "deg");
        c.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
        c.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
        c.style.setProperty("--lift", "-4px");
      });
      c.addEventListener("pointerleave", function () {
        ["--tx", "--ty"].forEach(function (v) { c.style.setProperty(v, "0deg"); });
        c.style.setProperty("--lift", "0px");
      });
    });

    // Spotlight on black sections
    document.querySelectorAll(".section-alt").forEach(function (s) {
      s.addEventListener("pointermove", function (e) {
        var r = s.getBoundingClientRect();
        s.style.setProperty("--mx", (e.clientX - r.left) + "px");
        s.style.setProperty("--my", (e.clientY - r.top) + "px");
        s.classList.add("lit");
      });
      s.addEventListener("pointerleave", function () { s.classList.remove("lit"); });
    });
  }

  // Steps: line draws, numbers pop in turn
  var steps = document.querySelector(".steps");
  if (steps) {
    steps.querySelectorAll(".step-num").forEach(function (n, k) { n.style.setProperty("--d", k); });
    new IntersectionObserver(function (e, o) {
      if (!e[0].isIntersecting) return;
      steps.classList.add("drawn"); o.disconnect();
    }, { rootMargin: "0px 0px -15% 0px" }).observe(steps);
  }

  // Count up: prices (¥30,000) and the hero stats (3 days, ¥30k+, 100%)
  function countUp(el) {
    var html = el.innerHTML;
    var m = html.match(/(\d[\d,]*)/);
    if (!m) return;
    var end = parseInt(m[1].replace(/,/g, ""), 10), comma = m[1].indexOf(",") > -1;
    var t0 = null, dur = 1300;
    el.classList.add("count");
    function frame(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
      el.innerHTML = html.replace(m[1], comma ? v.toLocaleString("en-US") : String(v));
      if (k < 1) requestAnimationFrame(frame); else el.innerHTML = html;
    }
    requestAnimationFrame(frame);
  }
  var cio = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      countUp(e.target); cio.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -10% 0px" });
  document.querySelectorAll(".price-card .price, .stats .stat b").forEach(function (el) { cio.observe(el); });
})();
