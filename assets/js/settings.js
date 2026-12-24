/* Archive OS — settings: theme, wallpaper, brand, profile
   Ported from archive-web/assets/js/settings.js; storage key and schema stay
   compatible, with an extra appearance block (mode + wallpaper) merged in. */
(function (A) {
  "use strict";

  const STORAGE_KEY = "quangz-gallery.settings.v2";

  const PRESETS = [
    { id: "default", label: "Mặc định", accent: "#a87dff", bg: "#060409" },
    { id: "sakura", label: "Sakura", accent: "#ff86b8", bg: "#0a050c" },
    { id: "ocean", label: "Ocean", accent: "#5ac8fa", bg: "#04070d" },
    { id: "emerald", label: "Emerald", accent: "#3ddc97", bg: "#040a08" },
    { id: "amber", label: "Amber", accent: "#f7b955", bg: "#0b0703" },
    { id: "crimson", label: "Crimson", accent: "#ff5f7a", bg: "#0b0407" },
    { id: "mono", label: "Mono", accent: "#c9c4d6", bg: "#07070a" },
  ];

  const WALLPAPERS = [
    {
      id: "aurora", label: "Aurora",
      css: "radial-gradient(58% 62% at 14% 8%, #3b2a7a 0%, transparent 62%), radial-gradient(52% 58% at 88% 18%, #0e5a8a 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #6b2a5e 0%, transparent 64%), #0b0a16",
      cssLight: "radial-gradient(58% 62% at 14% 8%, #c3c9ff 0%, transparent 62%), radial-gradient(52% 58% at 88% 18%, #ffd3ec 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #c4ecff 0%, transparent 64%), #e6e9fb",
    },
    {
      id: "sakura", label: "Sakura",
      css: "radial-gradient(60% 64% at 16% 10%, #ff9ec4 0%, transparent 60%), radial-gradient(52% 58% at 86% 20%, #7b3fa0 0%, transparent 60%), radial-gradient(70% 70% at 66% 96%, #4a2358 0%, transparent 64%), #2a1636",
      cssLight: "radial-gradient(60% 64% at 16% 10%, #ffd0e2 0%, transparent 60%), radial-gradient(52% 58% at 86% 20%, #f1d2ff 0%, transparent 60%), radial-gradient(70% 70% at 66% 96%, #fff0f6 0%, transparent 64%), #ffe7f0",
    },
    {
      id: "sunset", label: "Sunset",
      css: "radial-gradient(58% 62% at 14% 8%, #ff8a4c 0%, transparent 58%), radial-gradient(52% 58% at 88% 20%, #c13d6e 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #3b1c63 0%, transparent 64%), #120b1e",
      cssLight: "radial-gradient(58% 62% at 14% 8%, #ffd6b4 0%, transparent 58%), radial-gradient(52% 58% at 88% 20%, #ffc0d3 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #f2ddff 0%, transparent 64%), #ffe9dc",
    },
    {
      id: "ocean", label: "Ocean",
      css: "radial-gradient(58% 62% at 14% 8%, #1b7fa8 0%, transparent 60%), radial-gradient(52% 58% at 88% 18%, #0e4d7a 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #103a5c 0%, transparent 64%), #06121f",
      cssLight: "radial-gradient(58% 62% at 14% 8%, #b8e4ff 0%, transparent 60%), radial-gradient(52% 58% at 88% 18%, #cdf3ff 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #dbe8ff 0%, transparent 64%), #d4ebf8",
    },
    {
      id: "midnight", label: "Midnight",
      css: "radial-gradient(58% 62% at 14% 8%, #2c3560 0%, transparent 60%), radial-gradient(52% 58% at 88% 18%, #3a2a63 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #1a2550 0%, transparent 64%), #080a14",
      cssLight: "radial-gradient(58% 62% at 14% 8%, #d6dcff 0%, transparent 60%), radial-gradient(52% 58% at 88% 18%, #e7dcff 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #d9e3ff 0%, transparent 64%), #eceef8",
    },
    {
      id: "forest", label: "Forest",
      css: "radial-gradient(58% 62% at 14% 8%, #1f6b52 0%, transparent 60%), radial-gradient(52% 58% at 88% 18%, #2d5a3a 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #0e3b32 0%, transparent 64%), #06120e",
      cssLight: "radial-gradient(58% 62% at 14% 8%, #c8efdb 0%, transparent 60%), radial-gradient(52% 58% at 88% 18%, #dcf3d8 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #cdebe0 0%, transparent 64%), #e3f3ea",
    },
    {
      id: "ember", label: "Ember",
      css: "radial-gradient(58% 62% at 14% 8%, #b5431f 0%, transparent 60%), radial-gradient(52% 58% at 88% 18%, #6e1f1f 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #3a1220 0%, transparent 64%), #140808",
      cssLight: "radial-gradient(58% 62% at 14% 8%, #ffd2b8 0%, transparent 60%), radial-gradient(52% 58% at 88% 18%, #ffc7c2 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #ffe1cf 0%, transparent 64%), #fbe5dc",
    },
    {
      id: "mono", label: "Graphite",
      css: "radial-gradient(58% 62% at 14% 8%, #3a3a46 0%, transparent 60%), radial-gradient(52% 58% at 88% 18%, #26262e 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #1c1c22 0%, transparent 64%), #0a0a0d",
      cssLight: "radial-gradient(58% 62% at 14% 8%, #e2e2ea 0%, transparent 60%), radial-gradient(52% 58% at 88% 18%, #f3f3f8 0%, transparent 60%), radial-gradient(70% 70% at 70% 96%, #e0e0e8 0%, transparent 64%), #f0f0f4",
    },
  ];

  const DEFAULTS = {
    brand: {
      name: "QuangZ Gallery",
      tagline: "Every story deserves to be remembered.",
      iconText: "",
      iconKey: null,
      sealLabel: "An Archive Collection",
      sealName: "By QuangZ.",
    },
    theme: {
      accent: "#a87dff",
      bg: "#060409",
      preset: "default",
    },
    appearance: {
      mode: "dark",
      shell: "os",
      wallpaperType: "gradient",
      wallpaperPreset: "aurora",
      wallpaperColor: "#0b0a16",
      wallpaperKey: null,
      /* crop controls for image wallpapers: fit mode, zoom in %, focus point in % */
      wallpaperFit: "cover",
      wallpaperZoom: 100,
      wallpaperFocusX: 50,
      wallpaperFocusY: 50,
    },
    sources: {
      avsDomain: "animevietsub.zone",
    },
    profile: {
      name: "QuangZ",
      handle: "@quangz",
      location: "",
      bio: "Một góc nhỏ để giữ lại những câu chuyện đã xem, đang xem, và sẽ xem.",
      quote: "",
      joined: "",
      avatarKey: null,
      bannerKey: null,
      /* crop controls: focus point in %, zoom in %, banner height in px */
      bannerFocusY: 40,
      bannerFocusX: 50,
      bannerZoom: 100,
      bannerHeight: 200,
      links: [],
    },
  };

  const listeners = new Set();
  let current = null;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function merge(base, patch) {
    if (!patch || typeof patch !== "object") return base;
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    Object.keys(patch).forEach((key) => {
      const next = patch[key];
      if (next && typeof next === "object" && !Array.isArray(next) && base && typeof base[key] === "object" && base[key] !== null && !Array.isArray(base[key])) {
        out[key] = merge(base[key], next);
      } else if (next !== undefined) {
        out[key] = Array.isArray(next) ? next.slice() : next;
      }
    });
    return out;
  }

  function clampNum(value, min, max, fallback) {
    const n = Number(value);
    if (!isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.round(n * 10) / 10));
  }

  function sanitizeSettings(raw) {
    const base = merge(clone(DEFAULTS), raw || {});
    base.brand.name = String(base.brand.name || DEFAULTS.brand.name).slice(0, 60) || DEFAULTS.brand.name;
    base.brand.tagline = String(base.brand.tagline || "").slice(0, 140);
    base.brand.iconText = "";
    base.brand.sealLabel = String(base.brand.sealLabel || "").slice(0, 60);
    base.brand.sealName = String(base.brand.sealName || "").slice(0, 60);
    base.brand.iconKey = base.brand.iconKey || null;
    base.theme.accent = normaliseHex(base.theme.accent) || DEFAULTS.theme.accent;
    base.theme.bg = normaliseHex(base.theme.bg) || DEFAULTS.theme.bg;
    base.appearance.mode = base.appearance.mode === "light" ? "light" : "dark";
    base.appearance.shell = base.appearance.shell === "classic" ? "classic" : "os";
    base.appearance.wallpaperType = ["gradient", "solid", "image"].indexOf(base.appearance.wallpaperType) !== -1
      ? base.appearance.wallpaperType : "gradient";
    const presetIds = WALLPAPERS.map((w) => w.id);
    if (presetIds.indexOf(base.appearance.wallpaperPreset) === -1) base.appearance.wallpaperPreset = DEFAULTS.appearance.wallpaperPreset;
    base.appearance.wallpaperColor = normaliseHex(base.appearance.wallpaperColor) || DEFAULTS.appearance.wallpaperColor;
    base.appearance.wallpaperKey = base.appearance.wallpaperKey || null;
    base.appearance.wallpaperFit = ["cover", "contain"].indexOf(base.appearance.wallpaperFit) !== -1
      ? base.appearance.wallpaperFit : DEFAULTS.appearance.wallpaperFit;
    base.appearance.wallpaperZoom = clampNum(base.appearance.wallpaperZoom, 100, 200, 100);
    base.appearance.wallpaperFocusX = clampNum(base.appearance.wallpaperFocusX, 0, 100, 50);
    base.appearance.wallpaperFocusY = clampNum(base.appearance.wallpaperFocusY, 0, 100, 50);
    base.profile.name = String(base.profile.name || "").slice(0, 60);
    base.profile.handle = String(base.profile.handle || "").slice(0, 40);
    base.profile.location = String(base.profile.location || "").slice(0, 60);
    base.profile.bio = String(base.profile.bio || "").slice(0, 2000);
    base.profile.quote = String(base.profile.quote || "").slice(0, 240);
    base.profile.joined = String(base.profile.joined || "").slice(0, 20);
    base.profile.avatarKey = base.profile.avatarKey || null;
    base.profile.bannerKey = base.profile.bannerKey || null;
    base.profile.bannerFocusX = clampNum(base.profile.bannerFocusX, 0, 100, 50);
    base.profile.bannerFocusY = clampNum(base.profile.bannerFocusY, 0, 100, 40);
    base.profile.bannerZoom = clampNum(base.profile.bannerZoom, 100, 220, 100);
    base.profile.bannerHeight = clampNum(base.profile.bannerHeight, 140, 340, 200);
    base.profile.links = (Array.isArray(base.profile.links) ? base.profile.links : [])
      .map((link) => ({
        label: String((link && link.label) || "").slice(0, 40),
        url: String((link && link.url) || "").slice(0, 500),
      }))
      .filter((link) => link.url || link.label)
      .slice(0, 12);
    base.sources = base.sources && typeof base.sources === "object" ? base.sources : {};
    base.sources.avsDomain = normaliseDomain(base.sources.avsDomain) || DEFAULTS.sources.avsDomain;
    return base;
  }

  /* Domain only — scheme and path are stripped so the user can paste a full URL. */
  function normaliseDomain(value) {
    let raw = String(value || "").trim().toLowerCase();
    if (!raw) return "";
    raw = raw.replace(/^https?:\/\//, "").replace(/^\/+/, "");
    raw = raw.split(/[/?#]/)[0].replace(/:\d+$/, "").replace(/^www\./, "");
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(raw)) return "";
    return raw.slice(0, 120);
  }

  /* ---------------- colour helpers ---------------- */

  function normaliseHex(value) {
    const raw = String(value || "").trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(raw)) {
      return "#" + raw.split("").map((c) => c + c).join("").toLowerCase();
    }
    if (/^[0-9a-f]{6}$/i.test(raw)) return "#" + raw.toLowerCase();
    return null;
  }

  function hexToRgb(hex) {
    const clean = normaliseHex(hex) || "#000000";
    return [
      parseInt(clean.slice(1, 3), 16),
      parseInt(clean.slice(3, 5), 16),
      parseInt(clean.slice(5, 7), 16),
    ];
  }

  function clampByte(n) {
    return Math.max(0, Math.min(255, Math.round(n)));
  }

  function mix(a, b, t) {
    return [
      clampByte(a[0] + (b[0] - a[0]) * t),
      clampByte(a[1] + (b[1] - a[1]) * t),
      clampByte(a[2] + (b[2] - a[2]) * t),
    ];
  }

  function lighten(rgb, t) { return mix(rgb, [255, 255, 255], t); }
  function darken(rgb, t) { return mix(rgb, [0, 0, 0], t); }

  function rgbTriplet(rgb) { return rgb[0] + ", " + rgb[1] + ", " + rgb[2]; }

  function rgbToHex(rgb) {
    return "#" + rgb.map((n) => clampByte(n).toString(16).padStart(2, "0")).join("");
  }

  function readableInk(rgb) {
    return (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114) > 150;
  }

  function luminance(rgb) {
    return (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114) / 255;
  }

  /* ---------------- theme application ---------------- */

  function applyTheme(theme) {
    const accent = hexToRgb(theme.accent);
    const bg = hexToRgb(theme.bg);
    const deep = darken(accent, 0.3);
    const soft = lighten(accent, 0.32);
    const root = document.documentElement;

    root.style.setProperty("--accent-rgb", rgbTriplet(accent));
    root.style.setProperty("--accent-deep-rgb", rgbTriplet(deep));
    root.style.setProperty("--accent-soft-rgb", rgbTriplet(soft));
    root.style.setProperty("--accent", rgbToHex(accent));
    root.style.setProperty("--accent-deep", rgbToHex(deep));
    root.style.setProperty("--accent-soft-color", rgbToHex(soft));
    root.style.setProperty("--accent-ink", readableInk(accent) ? "#1a1327" : "#ffffff");

    root.style.setProperty("--bg", rgbToHex(bg));
    root.style.setProperty("--bg-soft", rgbToHex(lighten(bg, 0.05)));
    root.style.setProperty("--bg-rail", rgbToHex(darken(bg, 0.18)));

    root.style.setProperty("--glow-1-rgb", rgbTriplet(mix(accent, bg, 0.58)));
    root.style.setProperty("--glow-2-rgb", rgbTriplet(mix(accent, bg, 0.74)));
    root.style.setProperty("--glow-3-rgb", rgbTriplet(mix(deep, bg, 0.52)));

    const surface = luminance(bg) < 0.18;
    root.style.setProperty("--violet-ink", rgbToHex(darken(accent, 0.45)));
    document.body.dataset.accent = theme.preset || "custom";
    return { accent, bg, surface, contrast: readableInk(accent) ? "#1a1327" : "#ffffff" };
  }

  /* ---------------- appearance (light/dark + wallpaper) ---------------- */

  function wallpaperCss(appearance) {
    const mode = appearance.mode === "light" ? "light" : "dark";
    if (appearance.wallpaperType === "image" && appearance.wallpaperKey) {
      const url = A.media.url(appearance.wallpaperKey);
      if (url) return 'url("' + url + '") center / cover no-repeat';
    }
    if (appearance.wallpaperType === "solid") {
      return appearance.wallpaperColor || DEFAULTS.appearance.wallpaperColor;
    }
    const preset = WALLPAPERS.find((w) => w.id === appearance.wallpaperPreset) || WALLPAPERS[0];
    return mode === "light" ? preset.cssLight : preset.css;
  }

  /* CSS declarations for the wallpaper <img> layer: object-fit + object-position + zoom
     around the focus point, so the crop frame behaves like a banner cropper. */
  function wallpaperImageCss(appearance) {
    const fit = appearance.wallpaperFit || "cover";
    const zoom = clampNum(appearance.wallpaperZoom, 100, 200, 100) / 100;
    const fx = clampNum(appearance.wallpaperFocusX, 0, 100, 50);
    const fy = clampNum(appearance.wallpaperFocusY, 0, 100, 50);
    return "object-fit:" + fit + ";object-position:" + fx + "% " + fy + "%;" +
      "transform:scale(" + zoom + ");transform-origin:" + fx + "% " + fy + "%;";
  }

  function applyWallpaper() {
    const node = document.getElementById("wallpaper");
    if (!node) return;
    const appearance = current.appearance;
    const isImage = appearance.wallpaperType === "image" && appearance.wallpaperKey && A.media.url(appearance.wallpaperKey);
    node.dataset.wallpaper = appearance.wallpaperType === "image" ? "image" : appearance.wallpaperType;
    node.dataset.preset = appearance.wallpaperPreset;

    if (isImage) {
      let img = node.querySelector(".wallpaper__img");
      if (!img) {
        img = document.createElement("img");
        img.className = "wallpaper__img";
        img.alt = "";
        img.draggable = false;
        node.appendChild(img);
      }
      const url = A.media.url(appearance.wallpaperKey);
      if (img.getAttribute("src") !== url) img.src = url;
      img.style.cssText = wallpaperImageCss(appearance);
      node.style.background = appearance.wallpaperColor || DEFAULTS.appearance.wallpaperColor;
      node.style.backgroundSize = "";
      node.style.backgroundPosition = "";
      return;
    }

    const old = node.querySelector(".wallpaper__img");
    if (old) old.remove();
    node.style.background = wallpaperCss(appearance);
    node.style.backgroundSize = "cover";
    node.style.backgroundPosition = "center";
  }

  function applyAppearance(appearance) {
    const mode = appearance.mode === "light" ? "light" : "dark";
    const root = document.documentElement;
    root.classList.toggle("theme-dark", mode === "dark");
    root.classList.toggle("theme-light", mode === "light");
    root.dataset.shell = appearance.shell === "classic" ? "classic" : "os";
    document.body.classList.toggle("is-light", mode === "light");
    document.body.dataset.shell = root.dataset.shell;
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", mode);
    applyWallpaper();
  }

  /* ---------------- brand application ---------------- */

  /* Inlined by build.mjs from assets/img/default-icon.png — the built file has no external assets. */
  const DEFAULT_ICON = "__ARCHIVE_DEFAULT_ICON__";

  function iconUrl(brand) {
    const uploaded = brand && brand.iconKey ? A.media.url(brand.iconKey) : "";
    return uploaded || DEFAULT_ICON;
  }

  function iconMarkup(brand) {
    return '<img class="brand__mark-img" src="' + iconUrl(brand) + '" alt="">';
  }

  function faviconHref(brand) {
    return iconUrl(brand);
  }

  function applyBrand(brand) {
    const nameNode = document.getElementById("brandName");
    if (nameNode) nameNode.textContent = brand.name;
    const taglineNode = document.getElementById("brandTagline");
    if (taglineNode) {
      taglineNode.textContent = brand.tagline;
      taglineNode.hidden = !brand.tagline;
    }
    const markNodes = document.querySelectorAll("[data-brand-mark]");
    markNodes.forEach((markNode) => {
      markNode.innerHTML = iconMarkup(brand);
      markNode.classList.add("brand__mark--image");
      markNode.classList.remove("is-empty");
    });
    const sealLabel = document.getElementById("sealLabel");
    if (sealLabel) sealLabel.textContent = brand.sealLabel;
    const sealName = document.getElementById("sealName");
    if (sealName) sealName.textContent = brand.sealName;
    const icon = document.querySelector('link[rel="icon"]');
    if (icon) icon.setAttribute("href", faviconHref(brand));
  }

  /* ---------------- animevietsub domain ---------------- */

  function avsDomain() {
    return (current && current.sources && current.sources.avsDomain) || DEFAULTS.sources.avsDomain;
  }

  function isAvsHost(host) {
    return /(^|\.)animevietsub\.[a-z0-9-]+(\.[a-z0-9-]+)*$/i.test(String(host || ""));
  }

  /** Swap only the host of an animevietsub link; other links pass through untouched. */
  function rewriteAvsUrl(url, domain) {
    let u;
    try { u = new URL(String(url)); } catch (_) { return url; }
    if (!isAvsHost(u.hostname.replace(/^www\./i, ""))) return url;
    const target = normaliseDomain(domain) || avsDomain();
    if (!target || target === u.hostname.replace(/^www\./i, "").toLowerCase()) return url;
    u.protocol = "https:";
    u.hostname = target;
    return u.href;
  }

  /* ---------------- profile helpers ---------------- */

  function avatarUrl() {
    const key = current.profile.avatarKey;
    return key ? A.media.url(key) : "";
  }

  function bannerUrl() {
    const key = current.profile.bannerKey;
    return key ? A.media.url(key) : "";
  }

  /** Inline style for the profile banner: height, crop focus and zoom drive a CSS var set. */
  function bannerStyle(profile) {
    const p = profile || current.profile;
    return [
      "--cover-height:" + clampNum(p.bannerHeight, 140, 340, 200) + "px",
      "--cover-x:" + clampNum(p.bannerFocusX, 0, 100, 50) + "%",
      "--cover-y:" + clampNum(p.bannerFocusY, 0, 100, 40) + "%",
      "--cover-zoom:" + (clampNum(p.bannerZoom, 100, 220, 100) / 100),
    ].join(";");
  }

  function safeUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    if (/^mailto:/i.test(raw)) return raw;
    return "";
  }

  /* ---------------- persistence ---------------- */

  function read() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return sanitizeSettings(null);
      return sanitizeSettings(JSON.parse(raw));
    } catch (err) {
      console.warn("Không đọc được settings, dùng mặc định.", err);
      return sanitizeSettings(null);
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
      return true;
    } catch (err) {
      console.warn("Không ghi được settings.", err);
      return false;
    }
  }

  function emit() {
    listeners.forEach((fn) => {
      try { fn(current); } catch (err) { console.error(err); }
    });
  }

  function apply() {
    applyTheme(current.theme);
    applyAppearance(current.appearance);
    applyBrand(current.brand);
    const title = document.title || "";
    const suffix = " · " + current.brand.name;
    if (title.indexOf(" · ") !== -1) {
      document.title = title.split(" · ")[0] + suffix;
    }
  }

  function update(patch, options) {
    current = sanitizeSettings(merge(current, patch));
    save();
    apply();
    if (!options || options.silent !== true) emit();
    return current;
  }

  function setTheme(theme) { return update({ theme: theme }); }
  function setBrand(brand) { return update({ brand: brand }); }
  function setProfile(profile) { return update({ profile: profile }); }
  function setAppearance(appearance) { return update({ appearance: appearance }); }

  function toggleMode() {
    const next = current.appearance.mode === "light" ? "dark" : "light";
    update({ appearance: { mode: next } });
    return next;
  }

  function resetAll() {
    current = sanitizeSettings(null);
    save();
    apply();
    emit();
    return current;
  }

  function load(raw) {
    current = sanitizeSettings(raw);
    save();
    apply();
    return current;
  }

  function get() { return current; }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  current = read();
  /* Shell attribute must exist before os.js/classic.js execute their IIFE guard. */
  document.documentElement.dataset.shell = current.appearance.shell === "classic" ? "classic" : "os";

  A.settings = {
    STORAGE_KEY,
    DEFAULTS,
    PRESETS,
    WALLPAPERS,
    get,
    subscribe,
    update,
    setTheme,
    setBrand,
    setProfile,
    setAppearance,
    toggleMode,
    resetAll,
    load,
    apply,
    applyTheme,
    applyAppearance,
    applyWallpaper,
    applyBrand,
    wallpaperCss,
    wallpaperImageCss,
    avatarUrl,
    bannerUrl,
    bannerStyle,
    safeUrl,
    iconUrl,
    iconMarkup,
    normaliseHex,
    normaliseDomain,
    avsDomain,
    isAvsHost,
    rewriteAvsUrl,
    hexToRgb,
    rgbToHex,
    mix,
    lighten,
    darken,
    readableInk,
    exportable() {
      return clone(current);
    },
  };
})(window.Archive = window.Archive || {});
