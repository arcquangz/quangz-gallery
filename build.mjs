/* Archive OS — build a single self-contained index.html from src + assets.
   Usage: node build.mjs
   - inlines fonts (base64 woff2), CSS and JS
   - no external <link>, no <script src>, opens from file:// */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));

const CSS_FILES = [
  "assets/fonts/nunito.css",
  "assets/css/archive.css",
  "assets/css/os.css",
  "assets/css/classic.css",
];

const JS_FILES = [
  "assets/js/util.js",
  "assets/js/db.js",
  "assets/js/settings.js",
  "assets/js/state.js",
  "assets/js/components.js",
  "assets/js/editor.js",
  "assets/js/settingsApp.js",
  "assets/js/bio.js",
  "assets/js/noteApp.js",
  "assets/js/anime.js",
  "assets/js/classic.js",
  "assets/js/bootLoader.js",
  "assets/js/os.js",
  "assets/js/wallpaperApp.js",
];

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function inlineFonts(css, cssRel) {
  const cssDir = path.dirname(path.join(ROOT, cssRel));
  return css.replace(/url\((["']?)([^)"']+\.woff2)\1\)/g, (match, quote, ref) => {
    const fontPath = path.resolve(cssDir, ref);
    const data = fs.readFileSync(fontPath).toString("base64");
    return 'url("data:font/woff2;base64,' + data + '")';
  });
}

function bundleCss() {
  return CSS_FILES.map((rel) => {
    let css = read(rel);
    if (rel.endsWith("nunito.css")) css = inlineFonts(css, rel);
    const label = rel.replace(/^assets\//, "");
    return "/* ===== " + label + " ===== */\n" + css;
  }).join("\n");
}

function defaultIconDataUrl() {
  const icon = fs.readFileSync(path.join(ROOT, "assets/img/default-icon.png")).toString("base64");
  return "data:image/png;base64," + icon;
}

function bundleJs() {
  const defaultIcon = defaultIconDataUrl();
  return JS_FILES.map((rel) => {
    let js = read(rel).replace(/<\/script/gi, "<\\/script");
    if (js.includes("__ARCHIVE_DEFAULT_ICON__")) {
      js = js.replace(/__ARCHIVE_DEFAULT_ICON__/g, () => defaultIcon);
    }
    return "/* ===== " + rel.replace(/^assets\//, "") + " ===== */\n" + js;
  }).join("\n;\n");
}

function main() {
  const template = read("src/index.template.html");
  if (!template.includes("<!-- INLINE_CSS -->") || !template.includes("<!-- INLINE_JS -->")) {
    throw new Error("Template is missing INLINE_CSS / INLINE_JS markers.");
  }

  const css = bundleCss();
  const js = bundleJs();

  let html = template
    .replace("<!-- INLINE_CSS -->", () => "<style>\n" + css + "\n</style>")
    .replace("<!-- INLINE_JS -->", () => "<script>\n" + js + "\n</script>");

  // Guard: the single file must not reference any external asset.
  const external = html.match(/<link[^>]+href="(?!data:)[^"]+"|<script[^>]+src=/gi);
  if (external) throw new Error("External references remain: " + external.join(", "));

  const out = path.join(ROOT, "index.html");
  fs.writeFileSync(out, html);
  const kb = (Buffer.byteLength(html) / 1024).toFixed(0);
  console.log("Built index.html (" + kb + " KB) from " + CSS_FILES.length + " css + " + JS_FILES.length + " js files.");
}

main();
