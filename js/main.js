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

// Hero headline: wrap each word (each character in Japanese) so CSS can
// bring them in one by one; then the highlighted word gets its marker.
// Runs again when the language changes, which replays the animation.
function animateHeadline() {
  const h1 = document.querySelector(".hero h1");
  if (!h1) return;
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
  walk(h1);
  const step = 65, start = 250, dur = 750;
  const done = start + (i - 1) * step + dur;
  const hero = document.querySelector(".hero");
  hero.style.setProperty("--mark-delay", done - 250 + "ms");
  hero.style.setProperty("--after", done + 150 + "ms");
}
animateHeadline();
document.addEventListener("langchange", animateHeadline);
