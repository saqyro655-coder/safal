/*
 * Hero showcase. The sample sites take turns: one flies in, lands with a
 * small bounce, shows its 3 designs one after another, then flies away as
 * the next one lands. The panel next to it (.hero-panel) explains the
 * landed site in a few words that rise in, highlights the design being
 * shown, and the 4 steps light up in turn.
 * Pauses while pointed at and when off-screen. Visitors who prefer less
 * motion get gentle fades instead of flying.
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
  }

  function showDesign(n) {
    design = n;
    var card = cards[current];
    [].forEach.call(card.querySelectorAll(".deck-shot img"), function (img, i) { img.classList.toggle("on", i === n); });
    if (panel) [].forEach.call(panel.querySelectorAll(".hp-chips span"), function (c, i) { c.classList.toggle("on", i === n); });
  }

  function next() {
    var prev = current;
    current = (current + 1) % cards.length;
    if (prev >= 0) {
      cards[prev].classList.remove("is-current");
      cards[prev].classList.add("is-leaving");
      setTimeout(function (c) { return function () { c.classList.remove("is-leaving"); }; }(cards[prev]), 900);
    }
    var card = cards[current];
    design = 0;
    [].forEach.call(card.querySelectorAll(".deck-shot img"), function (img, i) { img.classList.toggle("on", i === 0); });
    card.classList.add("is-current");
    cards.forEach(function (c) { c.tabIndex = c === card ? 0 : -1; });
    fillPanel(card);
  }

  // One "tick" per design; after the 3rd design the next site lands
  function tick() {
    if (paused || !visible || document.hidden) return;
    var count = cards[current].querySelectorAll(".deck-shot img").length;
    if (design + 1 < count) showDesign(design + 1);
    else next();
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

  next();
  timer = setInterval(tick, calm ? DESIGN_MS * 2 : DESIGN_MS);
})();
