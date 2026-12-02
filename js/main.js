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
function splitWords(el) {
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
        frag.appendChild(w);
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
  const i = splitWords(h1);
  const step = 65, start = 250, dur = 750;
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
  function next() {
    var prev = imgs[i];
    imgs.forEach(function (im) { im.classList.remove("was"); });
    prev.classList.remove("on"); prev.classList.add("was");
    i = (i + 1) % imgs.length;
    if (imgs[i].loading === "lazy") imgs[i].loading = "eager";
    imgs[i].classList.add("on");
    cap.classList.add("swap");
    setTimeout(function () { label(); cap.classList.remove("swap"); }, 500);
  }
  function start() { if (!timer && !calm && visible && !document.hidden) timer = setInterval(next, 4200); }
  function stop() { clearInterval(timer); timer = null; }

  label();
  document.addEventListener("langchange", label);
  document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; visible ? start() : stop(); }).observe(box);
  }
  setTimeout(start, 1500);
})();
