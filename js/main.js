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

// Sample website cards: fly in one after another and land when scrolled to
const cardGrid = document.querySelector("#work .grid");
if (cardGrid && headingWatch) {
  cardGrid.querySelectorAll(".work-card").forEach((c, n) => c.style.setProperty("--n", n));
  new IntersectionObserver((entries, obs) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    cardGrid.classList.add("in");
    obs.disconnect();
  }), { rootMargin: "0px 0px -15% 0px" }).observe(cardGrid);
  document.documentElement.classList.add("anim-cards");
}

if (headingWatch) document.documentElement.classList.add("anim-headings");
animateHeadline();
animateHeadings();
document.addEventListener("langchange", () => { animateHeadline(); animateHeadings(); });
