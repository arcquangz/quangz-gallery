/* Archive OS — boot loader driver for the terminal overlay in src/index.template.html.
   Shared by os.js and classic.js; both shells call A.boot.finish() once their first view is rendered. */
(function (A) {
  "use strict";

  const MIN_MS = 550;
  const MAX_MS = 6000;
  const started = Date.now();
  let done = false;

  function byId(id) { return document.getElementById(id); }

  function show(id) {
    const node = byId(id);
    if (node) node.hidden = false;
  }

  function complete(id, text) {
    const node = byId(id);
    if (!node) return;
    node.hidden = false;
    const tag = node.querySelector(".qz-term__tag");
    if (tag) {
      tag.classList.remove("qz-term__tag--run");
      tag.classList.add("qz-term__tag--ok");
      tag.textContent = "✓";
    }
    const label = id === "qzLineLibrary" ? byId("qzLibraryText") : null;
    if (text && label) label.textContent = text;
    const cursor = node.querySelector(".qz-term__cursor");
    if (cursor) cursor.remove();
  }

  function hide() {
    if (done) return;
    done = true;
    clearTimeout(failsafe);
    const loader = byId("qzBoot");
    if (!loader) { document.body.classList.add("is-booted"); return; }
    loader.classList.add("is-done");
    setTimeout(() => {
      if (loader.parentNode) loader.parentNode.removeChild(loader);
      document.body.classList.add("is-booted");
    }, 400);
  }

  /* A stuck IndexedDB open must never leave the loader on screen forever. */
  const failsafe = setTimeout(() => {
    hide();
    document.body.classList.add("is-ready");
  }, MAX_MS);

  function themeApplied() { complete("qzLineTheme"); }
  function libraryOpening() { show("qzLineLibrary"); }

  async function finish() {
    const elapsed = Date.now() - started;
    if (elapsed < MIN_MS) await new Promise((resolve) => setTimeout(resolve, MIN_MS - elapsed));
    complete("qzLineLibrary", "archive ready");
    document.body.classList.add("is-ready");
    /* Let the shell finish fading in before the overlay lifts; fading both at once
       exposed the wallpaper layer behind the window for a beat. */
    setTimeout(hide, 240);
  }

  A.boot = { themeApplied, libraryOpening, finish, hide };
})(window.Archive = window.Archive || {});
