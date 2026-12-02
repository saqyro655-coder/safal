/*
 * Simple Japanese / English switcher shared by every page.
 *
 * How to use in HTML:
 *   <h2 data-ja="日本語の文">English text</h2>        -> swaps the element's content
 *   <input placeholder="Name" data-ja-placeholder="お名前">  -> swaps an attribute
 *   (attributes supported: placeholder, aria-label, content, href, title, alt)
 *
 * Pages with their own dynamic content can read window.siteLang ("ja" or "en")
 * and listen for the "langchange" event on document.
 *
 * A page that has no .lang-toggle button gets a floating one automatically.
 * Pages open in Japanese; the English choice is remembered per device.
 */
(function () {
  var KEY = "safal-lang";
  var ATTRS = ["placeholder", "aria-label", "content", "href", "title", "alt", "src"];

  function readSaved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function save(lang) {
    try { localStorage.setItem(KEY, lang); } catch (e) { /* private mode etc. */ }
  }

  function apply(lang) {
    document.documentElement.lang = lang;

    document.querySelectorAll("[data-ja]").forEach(function (el) {
      if (!el.hasAttribute("data-en")) el.setAttribute("data-en", el.innerHTML);
      el.innerHTML = lang === "ja" ? el.getAttribute("data-ja") : el.getAttribute("data-en");
    });

    ATTRS.forEach(function (attr) {
      document.querySelectorAll("[data-ja-" + attr + "]").forEach(function (el) {
        var store = "data-en-" + attr;
        if (!el.hasAttribute(store)) el.setAttribute(store, el.getAttribute(attr) || "");
        el.setAttribute(attr, lang === "ja" ? el.getAttribute("data-ja-" + attr) : el.getAttribute(store));
      });
    });

    document.querySelectorAll(".lang-toggle").forEach(function (btn) {
      btn.textContent = lang === "ja" ? "EN" : "日本語";
      btn.setAttribute("aria-label", lang === "ja" ? "Switch to English" : "日本語に切り替える");
    });

    window.siteLang = lang;
    document.dispatchEvent(new CustomEvent("langchange", { detail: lang }));
  }

  // Floating button for pages that don't place their own
  if (!document.querySelector(".lang-toggle")) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "lang-toggle";
    b.style.cssText =
      "position:fixed;right:16px;bottom:16px;z-index:100;padding:9px 16px;border-radius:20px;" +
      "border:none;background:#111827;color:#fff;font:600 14px/1 system-ui,sans-serif;" +
      "cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25);";
    document.body.appendChild(b);
  }

  document.addEventListener("click", function (e) {
    if (!e.target.closest(".lang-toggle")) return;
    var next = window.siteLang === "ja" ? "en" : "ja";
    save(next);
    apply(next);
  });

  // Japanese first for everyone; English only if the visitor chose it before
  apply(readSaved() === "en" ? "en" : "ja");
  document.documentElement.classList.remove("i18n-wait");
})();
