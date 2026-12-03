/*
 * Shared extras for the sample sites (samples/<name>/index.html):
 *
 * 1. Photo slots. Any element with data-photo="photos/hero-1.jpg" shows that
 *    photo once the file exists. Until then, its built-in artwork shows.
 *    Paths are relative to the sample's own folder.
 *
 * 2. Slideshow. <div class="ss" data-ss> with several <div class="ss-slide">
 *    inside. Slides fade every 5 seconds; dots let visitors pick one.
 *    Visitors who ask their phone for less motion get no auto-play.
 *
 * 3. Design styles. <html data-style-names="Traditional,Pop,Minimal"
 *    data-style-names-ja="和風,ポップ,ミニマル"> adds a "🎨" button that
 *    switches <html data-style="1|2|3">. Each sample's own CSS styles
 *    [data-style="2"] and [data-style="3"]. A link can open a style
 *    directly: samples/ramen/index.html?style=2
 */
(function () {
  var root = document.documentElement;
  var site = location.pathname.split("/").filter(Boolean).slice(-2, -1)[0] || "sample";
  var KEY = "safal-style-" + site;

  /* ---------- 1. Photo slots ---------- */
  // Each file is checked once; pages that redraw parts of themselves
  // (like the shop's product grid) call window.loadPhotos(element) again.
  var found = {};
  function fill(el, src) {
    el.style.backgroundImage = 'url("' + src + '")';
    el.classList.add("has-photo");
  }
  window.loadPhotos = function (scope) {
    (scope || document).querySelectorAll("[data-photo]").forEach(function (el) {
      var src = el.getAttribute("data-photo");
      if (found[src] === true) return fill(el, src);
      if (found[src] === false) return;
      var img = new Image();
      img.onload = function () {
        found[src] = true;
        document.querySelectorAll('[data-photo="' + src + '"]').forEach(function (e) { fill(e, src); });
      };
      img.onerror = function () { found[src] = false; };
      found[src] = "loading";
      img.src = src;
    });
  };
  window.loadPhotos();

  /* ---------- 2. Slideshows ---------- */
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll("[data-ss]").forEach(function (box) {
    var slides = Array.prototype.slice.call(box.querySelectorAll(".ss-slide"));
    if (slides.length < 2) { if (slides[0]) slides[0].classList.add("is-active"); return; }

    var dots = document.createElement("div");
    dots.className = "ss-dots";
    var current = 0, timer = null;

    // Once some slides have real photos, skip the ones still showing placeholders
    function usable(n) {
      var any = slides.some(function (s) { return s.classList.contains("has-photo"); });
      return !any || slides[n].classList.contains("has-photo");
    }
    function syncDots() {
      var shown = 0;
      slides.forEach(function (s, n) { var ok = usable(n); dots.children[n].hidden = !ok; if (ok) shown++; });
      dots.hidden = shown < 2;
    }
    function show(i) {
      var step = i < current ? -1 : 1, tries = 0;
      i = (i + slides.length) % slides.length;
      while (!usable(i) && tries++ < slides.length) i = (i + step + slides.length) % slides.length;
      syncDots();
      if (i === current) return;
      slides[current].classList.remove("is-active");
      dots.children[current].setAttribute("aria-current", "false");
      current = i;
      slides[current].classList.add("is-active");
      dots.children[current].setAttribute("aria-current", "true");
    }
    function start() {
      if (calm) return;
      stop();
      timer = setInterval(function () { show(current + 1); }, 5000);
    }
    function stop() { if (timer) clearInterval(timer); timer = null; }

    slides.forEach(function (s, i) {
      var d = document.createElement("button");
      d.type = "button";
      d.setAttribute("aria-label", "Slide " + (i + 1));
      d.setAttribute("aria-current", "false");
      d.addEventListener("click", function () { show(i); start(); });
      dots.appendChild(d);
    });
    box.appendChild(dots);

    slides[0].classList.add("is-active");
    dots.children[0].setAttribute("aria-current", "true");
    setTimeout(syncDots, 1500);   // after the photo checks have finished

    // Swipe on phones
    var x0 = null;
    box.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) { show(current + (dx < 0 ? 1 : -1)); start(); }
      x0 = null;
    });

    // Don't run in a background tab
    document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
    start();
  });

  /* ---------- Try-your-name: ?name=Sakura Bakery puts that name in the logo ---------- */
  var tryName = (new URLSearchParams(location.search).get("name") || "").trim().slice(0, 30);
  if (tryName) {
    var logo = document.querySelector(".logo");
    if (logo) {
      // Keep any small subtitle (like the ramen logo's) out; just show the name
      logo.textContent = tryName;
      logo.removeAttribute("data-ja");
    }
    document.title = tryName + " — sample by SafalSites";
    var note = document.createElement("div");
    note.className = "try-note";
    note.textContent = window.siteLang !== "en"
      ? "「" + tryName + "」でのイメージです（SafalSitesのサンプル）"
      : "Preview with your name: " + tryName + " (SafalSites sample)";
    document.body.appendChild(note);
    setTimeout(function () { note.classList.add("hide"); }, 5000);
  }

  /* ---------- 3. Design styles ---------- */
  var namesEn = (root.getAttribute("data-style-names") || "").split(",");
  var namesJa = (root.getAttribute("data-style-names-ja") || "").split(",");
  if (namesEn.length < 2 || !namesEn[0]) { demoBar(); return; }

  function readSaved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } }

  var fromUrl = (location.search.match(/[?&]style=(\d)/) || [])[1];
  var style = +(fromUrl || readSaved() || 1);
  if (!(style >= 1 && style <= namesEn.length)) style = 1;

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "style-toggle";
  document.body.appendChild(btn);

  function label() {
    var ja = window.siteLang === "ja";
    var name = (ja ? namesJa[style - 1] : namesEn[style - 1]) || namesEn[style - 1];
    btn.textContent = "🎨 " + name + "  " + style + "/" + namesEn.length;
    btn.setAttribute("aria-label", (ja ? "デザインを切り替える（現在：" : "Change design (now: ") + name + (ja ? "）" : ")"));
  }
  function apply(n) {
    style = n;
    root.setAttribute("data-style", String(n));
    label();
  }

  btn.addEventListener("click", function () {
    var next = style % namesEn.length + 1;
    save(String(next));
    apply(next);
  });
  document.addEventListener("langchange", label);
  apply(style);
  demoBar();
})();

/* ---------- 4. One small bar for the sample controls ----------
   "Back to SafalSites", the design switch and the language switch sit
   together at the bottom instead of three separate floating buttons. */
function demoBar() {
  if (document.querySelector(".demo-bar")) return;
  var parts = [".back", ".style-toggle", ".lang-toggle"]
    .map(function (q) { return document.querySelector(q); })
    .filter(Boolean);
  if (parts.length < 2) return;
  var bar = document.createElement("div");
  bar.className = "demo-bar";
  parts.forEach(function (el) { el.removeAttribute("style"); bar.appendChild(el); });
  document.body.appendChild(bar);
  document.documentElement.classList.add("has-demo-bar");
}
