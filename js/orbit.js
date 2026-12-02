/*
 * Hero: the sample sites revolve in a tilted ring. The panel next to it
 * (.hero-panel) explains the card at the front: what the site includes,
 * its 3 designs and a link to open it. The 4 steps light up in turn.
 * Stops when off-screen; no motion for visitors who prefer less motion.
 */
(function () {
  var box = document.querySelector(".hero-3d");
  if (!box) return;
  var cards = [].slice.call(box.querySelectorAll(".orbit-card"));
  var steps = [].slice.call(box.querySelectorAll(".orbit-steps li"));
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var angle = 0.4, speed = 0.0045, paused = false, visible = true, running = false;

  // The explanation panel follows the card at the front
  var panel = document.querySelector(".hero-panel");
  var front = null;
  function fillPanel(card) {
    if (!panel || !card) return;
    var ja = window.siteLang === "ja";
    var pick = function (k) { return card.getAttribute("data-" + k + (ja ? "-ja" : "-en")) || ""; };
    panel.classList.add("swap");
    setTimeout(function () {
      panel.querySelector(".hp-type").textContent = pick("type") + (ja ? "のホームページ" : " website");
      panel.querySelector(".hp-name").textContent = "· " + card.getAttribute("data-name");
      panel.querySelector(".hp-desc").textContent = pick("desc");
      panel.querySelector(".hp-chips").innerHTML = pick("styles").split(",").map(function (n) {
        return "<span>" + n + "</span>";
      }).join("");
      panel.querySelector(".hp-demo").setAttribute("href", card.getAttribute("href"));
      panel.classList.remove("swap");
    }, panel.classList.contains("ready") ? 250 : 0);
    panel.classList.add("ready");
  }
  document.addEventListener("langchange", function () { fillPanel(front); });

  function place() {
    var best = null, bestDepth = -2;
    var w = box.clientWidth, h = box.clientHeight;
    var cw = cards[0] ? cards[0].offsetWidth : 120;
    // Keep the front cards inside the box (and the screen) on narrow phones
    var rx = Math.min(w * 0.42, w / 2 - cw / 2 - 6), ry = h * 0.2, cy = h * 0.48;
    cards.forEach(function (c, i) {
      var a = angle + (i / cards.length) * Math.PI * 2;
      var x = Math.sin(a) * rx;
      var depth = Math.cos(a);          // 1 = front, -1 = back
      var y = cy + depth * ry;
      var s = 0.72 + 0.28 * (depth + 1) / 2;
      c.style.transform =
        "translate(-50%, -50%) translate(" + (w / 2 + x).toFixed(1) + "px," + y.toFixed(1) + "px) " +
        "perspective(900px) scale(" + s.toFixed(3) + ") rotateY(" + (Math.sin(a) * -28).toFixed(1) + "deg)";
      c.style.zIndex = Math.round((depth + 1) * 10);
      c.style.opacity = (0.45 + 0.55 * (depth + 1) / 2).toFixed(2);
      c.tabIndex = depth > 0.3 ? 0 : -1;
      if (depth > bestDepth) { bestDepth = depth; best = c; }
    });
    if (best !== front) {
      if (front) front.classList.remove("front");
      front = best; front.classList.add("front");
      fillPanel(front);
    }
  }

  function frame() {
    running = false;
    if (!visible || document.hidden) return;
    if (!paused) angle += speed;
    place();
    if (!calm) loop();
  }
  function loop() { if (!running) { running = true; requestAnimationFrame(frame); } }

  // Pause while a card is pointed at or focused, so it can be clicked
  cards.forEach(function (c) {
    c.addEventListener("pointerenter", function () { paused = true; });
    c.addEventListener("pointerleave", function () { paused = false; });
    c.addEventListener("focus", function () { paused = true; });
    c.addEventListener("blur", function () { paused = false; });
  });

  // Caption: one step at a time
  var stepNow = 0;
  function showStep(n) {
    steps.forEach(function (li, i) { li.classList.toggle("on", i === n); });
  }
  showStep(0);
  if (!calm && steps.length) setInterval(function () {
    if (document.hidden) return;
    stepNow = (stepNow + 1) % steps.length;
    showStep(stepNow);
  }, 2600);
  else box.classList.add("steps-all");

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; if (visible) loop(); }).observe(box);
  }
  document.addEventListener("visibilitychange", function () { if (!document.hidden) loop(); });
  window.addEventListener("resize", function () { place(); });
  box.classList.add("orbit-ready");
  place();
  loop();
})();
