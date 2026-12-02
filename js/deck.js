/*
 * Hero showcase. The sample sites take turns: one flies in, lands with a
 * small bounce, shows its 3 designs one after another, then flies away as
 * the next one lands. The panel next to it (.hero-panel) explains the
 * landed site in a few words that rise in, highlights the design being
 * shown, and the 4 steps light up in turn.
 * Visitors can swipe (or drag) the card: left for the next site, right
 * for the previous one; arrows and dots do the same. Autoplay waits a few
 * seconds after that, pauses while pointed at and when off-screen.
 * Visitors who prefer less motion get gentle fades instead of flying.
 */
(function () {
  var deck = document.querySelector(".deck");
  if (!deck) return;
  var cards = [].slice.call(deck.querySelectorAll(".deck-card"));
  var panel = document.querySelector(".hero-panel");
  var steps = [].slice.call(document.querySelectorAll(".orbit-steps li"));
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm) deck.classList.add("calm");

  var DESIGN_MS = 1700;   // how long each design shows
  var current = -1, design = 0, timer = null, paused = false, visible = true;

  // Words rise in one by one (characters in Japanese)
  function riseText(el, text) {
    el.textContent = "";
    var ja = window.siteLang === "ja";
    var parts = ja ? text.split("") : text.split(/(\s+)/);
    var i = 0;
    parts.forEach(function (p) {
      if (!p) return;
      if (/^\s+$/.test(p)) { el.appendChild(document.createTextNode(p)); return; }
      var w = document.createElement("span");
      w.className = "w";
      w.style.setProperty("--i", i++);
      w.textContent = p;
      el.appendChild(w);
    });
  }

  function fillPanel(card) {
    if (!panel || !card) return;
    var ja = window.siteLang === "ja";
    var pick = function (k) { return card.getAttribute("data-" + k + (ja ? "-ja" : "-en")) || ""; };
    riseText(panel.querySelector(".hp-type"), pick("type") + (ja ? "のホームページ" : " website"));
    panel.querySelector(".hp-name").textContent = card.getAttribute("data-name");
    riseText(panel.querySelector(".hp-desc"), pick("desc"));
    panel.querySelector(".hp-chips").innerHTML = pick("styles").split(",").map(function (n, i) {
      return '<span class="' + (i === design ? "on" : "") + '">' + n + "</span>";
    }).join("");
    panel.querySelector(".hp-demo").setAttribute("href", card.getAttribute("href"));
    var form = panel.querySelector(".hp-try");
    if (form) form.setAttribute("action", card.getAttribute("href"));
    updateLike();
  }

  // "I like this one": opens LINE with a ready message naming the sample
  // and the design on screen (LINE's oaMessage link for official accounts)
  function updateLike() {
    var like = panel && panel.querySelector(".hp-like");
    var card = cards[current];
    if (!like || !card) return;
    var ja = window.siteLang === "ja";
    var type = card.getAttribute("data-type-" + (ja ? "ja" : "en"));
    var designName = (card.getAttribute("data-styles-" + (ja ? "ja" : "en")) || "").split(",")[design] || "";
    var msg = ja
      ? "こんにちは！サンプルの「" + type + "」（" + designName + "デザイン）が気に入りました。うちのお店でも作れますか？"
      : "Hi! I like your " + type + " sample in the " + designName + " design. Could you make one for my shop?";
    like.setAttribute("href", "https://line.me/R/oaMessage/%40709xqgza/?" + encodeURIComponent(msg));
  }

  function showDesign(n) {
    design = n;
    var card = cards[current];
    [].forEach.call(card.querySelectorAll(".deck-shot img"), function (img, i) { img.classList.toggle("on", i === n); });
    if (panel) [].forEach.call(panel.querySelectorAll(".hp-chips span"), function (c, i) { c.classList.toggle("on", i === n); });
    updateLike();
  }

  // Show site number n. dir: 1 = came from the right (next), -1 = from the left (back)
  function go(n, dir) {
    var prev = current;
    current = (n + cards.length) % cards.length;
    if (prev === current) return;
    if (prev >= 0) {
      var old = cards[prev];
      old.classList.remove("is-current", "from-left");
      // (a dragged card keeps its position and flies off from there)
      old.classList.toggle("to-right", dir < 0);
      old.classList.add("is-leaving");
      setTimeout(function () { old.classList.remove("is-leaving", "to-right"); old.style.transform = ""; }, 900);
    }
    var card = cards[current];
    card.classList.toggle("from-left", dir < 0);
    design = 0;
    [].forEach.call(card.querySelectorAll(".deck-shot img"), function (img, i) { img.classList.toggle("on", i === 0); });
    card.classList.add("is-current");
    cards.forEach(function (c) { c.tabIndex = c === card ? 0 : -1; });
    fillPanel(card);
    dots.forEach(function (d, i) { d.setAttribute("aria-current", i === current ? "true" : "false"); });
  }
  function next() { go(current + 1, 1); }

  // One "tick" per design; after the 3rd design the next site lands
  var holdUntil = 0;
  function tick() {
    if (paused || dragging || !visible || document.hidden || Date.now() < holdUntil) return;
    var count = cards[current].querySelectorAll(".deck-shot img").length;
    if (design + 1 < count) showDesign(design + 1);
    else next();
  }

  // Hold still while someone types their shop name
  if (panel) {
    panel.addEventListener("focusin", function () { paused = true; });
    panel.addEventListener("focusout", function () { paused = false; });
  }
  deck.addEventListener("pointerenter", function () { paused = true; });
  deck.addEventListener("pointerleave", function () { paused = false; });
  deck.addEventListener("focusin", function () { paused = true; });
  deck.addEventListener("focusout", function () { paused = false; });

  // The 4 steps light up in turn
  var step = 0;
  function showStep() { steps.forEach(function (li, i) { li.classList.toggle("on", i === step); }); }
  showStep();
  if (steps.length && !calm) setInterval(function () {
    if (document.hidden) return;
    step = (step + 1) % steps.length; showStep();
  }, 2600);
  else if (panel) panel.classList.add("steps-all");

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(deck);
  }
  document.addEventListener("langchange", function () { fillPanel(cards[current]); showDesign(design); });

  // Arrows and dots
  var ja0 = document.documentElement.lang === "ja";
  var nav = document.createElement("div");
  nav.className = "deck-nav";
  nav.innerHTML =
    '<button type="button" class="deck-arrow" data-dir="-1" aria-label="Previous sample">‹</button>' +
    '<span class="deck-dots"></span>' +
    '<button type="button" class="deck-arrow" data-dir="1" aria-label="Next sample">›</button>' +
    '<span class="deck-hint" aria-hidden="true">' + (ja0 ? "← スワイプ →" : "← Swipe →") + "</span>";
  deck.parentNode.appendChild(nav);
  var dots = cards.map(function (c, i) {
    var d = document.createElement("button");
    d.type = "button";
    d.setAttribute("aria-label", c.getAttribute("data-name"));
    d.addEventListener("click", function () { manual(i, i < current ? -1 : 1); });
    nav.querySelector(".deck-dots").appendChild(d);
    return d;
  });
  [].forEach.call(nav.querySelectorAll(".deck-arrow"), function (b) {
    b.addEventListener("click", function () { var d = +b.getAttribute("data-dir"); manual(current + d, d); });
  });
  function manual(n, dir) {
    holdUntil = Date.now() + 6000;      // let them look before autoplay continues
    nav.classList.add("used");
    go(n, dir);
  }

  // Swipe / drag: the card follows the finger, then flies off that way
  var dragging = false, startX = 0, startY = 0, dx = 0, moved = false;
  deck.addEventListener("pointerdown", function (e) {
    if (e.button !== 0 || current < 0) return;
    dragging = true; moved = false; startX = e.clientX; startY = e.clientY; dx = 0;
  });
  window.addEventListener("pointermove", function (e) {
    if (!dragging) return;
    dx = e.clientX - startX;
    var dy = e.clientY - startY;
    if (!moved && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) { dragging = false; return; } // scrolling the page
    if (Math.abs(dx) > 8) moved = true;
    if (moved && !calm) {
      var c = cards[current];
      c.style.animation = "none";
      c.style.opacity = "1";
      c.style.transform = "translateX(" + dx + "px) rotate(" + dx / 22 + "deg)";
    }
  });
  window.addEventListener("pointerup", function () {
    if (!dragging) return;
    dragging = false;
    var c = cards[current];
    c.style.animation = ""; c.style.opacity = "";
    if (moved && Math.abs(dx) > 60) manual(current + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    else c.style.transform = "";
  });
  window.addEventListener("pointercancel", function () {
    if (!dragging) return;
    dragging = false;
    var c = cards[current]; c.style.animation = ""; c.style.opacity = ""; c.style.transform = "";
  });
  // Stop the browser from dragging the link itself
  deck.addEventListener("dragstart", function (e) { e.preventDefault(); });
  // A drag is not a tap: don't open the sample after dragging
  deck.addEventListener("click", function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);

  go(0, 1);
  timer = setInterval(tick, calm ? DESIGN_MS * 2 : DESIGN_MS);
})();
