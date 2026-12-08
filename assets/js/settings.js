/* QuangZ Gallery — site settings: theme, brand, profile */
(function (A) {
  "use strict";

  const STORAGE_KEY = "quangz-gallery.settings.v2";

  const PRESETS = [
    { id: "violet", label: "Violet", accent: "#a87dff", bg: "#060409" },
    { id: "sakura", label: "Sakura", accent: "#ff86b8", bg: "#0a050c" },
    { id: "ocean", label: "Ocean", accent: "#5ac8fa", bg: "#04070d" },
    { id: "emerald", label: "Emerald", accent: "#3ddc97", bg: "#040a08" },
    { id: "amber", label: "Amber", accent: "#f7b955", bg: "#0b0703" },
    { id: "crimson", label: "Crimson", accent: "#ff5f7a", bg: "#0b0407" },
    { id: "mono", label: "Mono", accent: "#c9c4d6", bg: "#07070a" },
  ];

  const DEFAULTS = {
    brand: {
      name: "QuangZ Gallery",
      tagline: "Every story deserves to be remembered.",
      iconText: "夏",
      iconKey: null,
      sealLabel: "An Archive Collection",
      sealName: "By QuangZ.",
    },
    theme: {
      accent: "#a87dff",
      bg: "#060409",
      preset: "violet",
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

  function sanitizeSettings(raw) {    const base = merge(clone(DEFAULTS), raw || {});
    base.brand.name = String(base.brand.name || DEFAULTS.brand.name).slice(0, 60) || DEFAULTS.brand.name;
    base.brand.tagline = String(base.brand.tagline || "").slice(0, 140);
    base.brand.iconText = String(base.brand.iconText || "").slice(0, 4);
    base.brand.sealLabel = String(base.brand.sealLabel || "").slice(0, 60);
    base.brand.sealName = String(base.brand.sealName || "").slice(0, 60);
    base.brand.iconKey = base.brand.iconKey || null;
    base.theme.accent = normaliseHex(base.theme.accent) || DEFAULTS.theme.accent;
    base.theme.bg = normaliseHex(base.theme.bg) || DEFAULTS.theme.bg;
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
    return base;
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

    root.style.setProperty("--bg", rgbToHex(bg));
    root.style.setProperty("--bg-soft", rgbToHex(lighten(bg, 0.05)));
    root.style.setProperty("--bg-rail", rgbToHex(darken(bg, 0.18)));

    root.style.setProperty("--glow-1-rgb", rgbTriplet(mix(accent, bg, 0.58)));
    root.style.setProperty("--glow-2-rgb", rgbTriplet(mix(accent, bg, 0.74)));
    root.style.setProperty("--glow-3-rgb", rgbTriplet(mix(deep, bg, 0.52)));

    const surface = luminance(bg) < 0.18;
    root.style.setProperty("--ink", surface ? "#f2edfb" : "#191324");
    root.style.setProperty("--ink-soft", surface ? "#d7cfe9" : "#3b3350");
    root.style.setProperty("--muted", surface ? "#9c91b0" : "#5d5573");
    root.style.setProperty("--muted-dim", surface ? "#71688a" : "#6b637f");
    root.style.setProperty("--surface", surface ? "rgba(255,255,255,.032)" : "rgba(20,12,34,.04)");
    root.style.setProperty("--surface-2", surface ? "rgba(255,255,255,.055)" : "rgba(20,12,34,.07)");
    root.style.setProperty("--surface-3", surface ? "rgba(255,255,255,.085)" : "rgba(20,12,34,.1)");
    root.style.setProperty("--line-soft", surface ? "rgba(255,255,255,.06)" : "rgba(20,12,34,.12)");
    root.style.setProperty("--violet-ink", rgbToHex(darken(accent, 0.45)));

    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", surface ? "dark" : "light");
    document.body.classList.toggle("is-light", !surface);
    document.body.dataset.accent = theme.preset || "custom";
    return { accent, bg, surface, contrast: readableInk(accent) ? "#1a1327" : "#ffffff" };
  }

  /* ---------------- brand application ---------------- */

  function iconMarkup(brand) {
    const url = brand.iconKey ? A.media.url(brand.iconKey) : "";
    if (url) return '<img class="brand__mark-img" src="' + url + '" alt="">';
    return A.util.esc(brand.iconText || "夏");
  }

  function faviconHref(brand) {
    const url = brand.iconKey ? A.media.url(brand.iconKey) : "";
    if (url) return url;
    const text = encodeURIComponent(brand.iconText || "夏");
    return "data:image/svg+xml," +
      "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E" +
      "%3Crect width='64' height='64' rx='16' fill='" + encodeURIComponent("#0b0712") + "'/%3E" +
      "%3Ctext x='32' y='44' font-size='32' text-anchor='middle' fill='" + encodeURIComponent(current.theme.accent) +
      "' font-family='Nunito,Segoe UI,sans-serif'%3E" + text + "%3C/text%3E%3C/svg%3E";
  }

  function applyBrand(brand) {
    const nameNode = document.getElementById("brandName");
    if (nameNode) nameNode.textContent = brand.name;

    const taglineNode = document.getElementById("brandTagline");
    if (taglineNode) {
      taglineNode.textContent = brand.tagline;
      taglineNode.hidden = !brand.tagline;
    }

    const markNode = document.getElementById("brandMark");
    if (markNode) {
      markNode.innerHTML = iconMarkup(brand);
      markNode.classList.toggle("brand__mark--image", Boolean(brand.iconKey && A.media.url(brand.iconKey)));
    }

    const sealLabel = document.getElementById("sealLabel");
    if (sealLabel) sealLabel.textContent = brand.sealLabel;
    const sealName = document.getElementById("sealName");
    if (sealName) sealName.textContent = brand.sealName;

    const icon = document.querySelector('link[rel="icon"]');
    if (icon) icon.setAttribute("href", faviconHref(brand));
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

  function setTheme(theme) {
    return update({ theme: theme });
  }

  function setBrand(brand) {
    return update({ brand: brand });
  }

  function setProfile(profile) {
    return update({ profile: profile });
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

  A.settings = {
    DEFAULTS,
    PRESETS,
    get,
    subscribe,
    update,
    setTheme,
    setBrand,
    setProfile,
    resetAll,
    load,
    apply,
    applyTheme,
    applyBrand,
    avatarUrl,
    bannerUrl,
    bannerStyle,
    safeUrl,
    iconMarkup,
    normaliseHex,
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
