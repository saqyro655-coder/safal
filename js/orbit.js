/*
 * Hero: the sample sites revolve around the glass shape in a tilted ring,
 * and the caption below steps through how the service works.
 * Cards behind the glass go under it (lower z-index than the canvas).
 * Stops when off-screen; no motion for visitors who prefer less motion.
 */
(function () {
  var box = document.querySelector(".hero-3d");
  if (!box) return;
  var cards = [].slice.call(box.querySelectorAll(".orbit-card"));
  var steps = [].slice.call(box.querySelectorAll(".orbit-steps li"));
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var angle = 0.4, speed = 0.0045, paused = false, visible = true, running = false;

  function place() {
    var w = box.clientWidth, h = box.clientHeight;
    var cw = cards[0] ? cards[0].offsetWidth : 120;
    // Keep the front cards inside the box (and the screen) on narrow phones
    var rx = Math.min(w * 0.44, w / 2 - cw / 2 - 6), ry = h * 0.12, cy = h * 0.46;
    cards.forEach(function (c, i) {
      var a = angle + (i / cards.length) * Math.PI * 2;
      var x = Math.sin(a) * rx;
      var depth = Math.cos(a);          // 1 = front, -1 = back
      var y = cy + depth * ry;
      var s = 0.72 + 0.28 * (depth + 1) / 2;
      c.style.transform =
        "translate(-50%, -50%) translate(" + (w / 2 + x).toFixed(1) + "px," + y.toFixed(1) + "px) " +
        "perspective(900px) scale(" + s.toFixed(3) + ") rotateY(" + (Math.sin(a) * -28).toFixed(1) + "deg)";
      c.style.zIndex = depth > 0 ? 3 : 0;
      c.style.opacity = (0.45 + 0.55 * (depth + 1) / 2).toFixed(2);
      c.tabIndex = depth > 0.3 ? 0 : -1;
    });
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
