/* Archive OS — shared utilities (ported from archive-web/assets/js/util.js) */
(function (A) {
  "use strict";

  const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
  }

  function uid(prefix) {
    const rand = Math.random().toString(36).slice(2, 8);
    return (prefix || "id") + "_" + Date.now().toString(36) + "_" + rand;
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function debounce(fn, wait) {
    let t = 0;
    return function debounced() {
      const args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(() => fn.apply(ctx, args), wait);
    };
  }

  function el(html) {
    const tpl = document.createElement("template");
    tpl.innerHTML = String(html).trim();
    return tpl.content.firstElementChild;
  }

  function bytes(n) {
    if (!n) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const i = Math.min(units.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
    const v = n / Math.pow(1024, i);
    return (v >= 10 || i === 0 ? Math.round(v) : v.toFixed(1)) + " " + units[i];
  }

  function formatNumber(n) {
    return Number(n || 0).toLocaleString("vi-VN");
  }

  function formatDate(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "short", year: "numeric" });
  }

  function formatDateLong(iso) {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
  }

  function progressOf(anime) {
    const total = Number(anime.totalEpisodes) || 0;
    const cur = Number(anime.currentEpisode) || 0;
    if (!total) return cur > 0 ? { percent: 0, ratio: 0, label: String(cur) } : { percent: 0, ratio: 0, label: "" };
    return { percent: clamp((cur / total) * 100, 0, 100), ratio: cur / total, label: cur + "/" + total };
  }

  function statusLabel(status) {
    return { watching: "Watching", completed: "Completed", plan: "Plan to Watch" }[status] || "Chưa rõ";
  }

  const SEASON_LABELS = { winter: "Winter", spring: "Spring", summer: "Summer", fall: "Fall" };

  function seasonLabel(season) {
    if (!season) return "";
    const raw = String(season).trim();
    if (!raw) return "";
    return SEASON_LABELS[raw.toLowerCase()] || raw.slice(0, 40);
  }

  function seasonText(anime) {
    const s = seasonLabel(anime.season);
    const y = anime.releaseYear ? String(anime.releaseYear) : "";
    return [s, y].filter(Boolean).join(" ") || "—";
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function parseGenres(text) {
    return String(text || "")
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function normalizeText(s) {
    return String(s || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d");
  }

  function matchText(haystack, needle) {
    if (!needle) return true;
    return normalizeText(haystack).indexOf(normalizeText(needle)) !== -1;
  }

  function isImageName(name) {
    return /\.(jpe?g|png|webp)$/i.test(String(name || ""));
  }

  /* Deterministic cover art seed — same title, same colour and motif. */
  function hashOf(str) {
    let h = 2166136261;
    const s = String(str || "");
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function hueOf(title) { return hashOf(title) % 360; }
  function motifOf(title) { return hashOf(title + "#m") % 4; }

  /* Episode counters group by the tag already on the part — no extra field. */
  const PART_KINDS = ["ss", "movie", "ova", "special"];
  const PART_LABELS = { ss: "SS", movie: "Movie", ova: "OVA", special: "Special" };

  function partKindOf(anime) {
    const tags = Array.isArray(anime && anime.extraTags) ? anime.extraTags : [];
    const norm = tags.map((t) => String(t || "").trim().toLowerCase());
    if (norm.indexOf("movie") !== -1) return "movie";
    if (norm.indexOf("ova") !== -1) return "ova";
    if (norm.indexOf("special") !== -1) return "special";
    return "ss";
  }

  function partKindLabel(kind) {
    const raw = String(kind || "").toLowerCase();
    return PART_LABELS[PART_KINDS.indexOf(raw) !== -1 ? raw : "ss"];
  }

  /* ---------------- synced part labels ----------------
     One scheme per series: explicit tags win; untagged parts take the next
     free SS number in part order. No P1/P2 fallback anywhere. */
  const SS_TAG_RE = /^ss\s*(\d+)$/i;
  const PART_TAG_RE = /^(ss\s*\d+|movie|ova|special|recap|ona|final season|side story|spin-off)$/i;

  function ssNumberOf(tag) {
    const m = SS_TAG_RE.exec(String(tag || "").trim());
    return m ? parseInt(m[1], 10) : 0;
  }

  function normalisePartTag(tag) {
    const raw = String(tag || "").trim();
    const n = ssNumberOf(raw);
    return n ? "SS" + n : raw;
  }

  function explicitPartLabel(anime) {
    const tags = (anime && Array.isArray(anime.extraTags) ? anime.extraTags : [])
      .map((t) => String(t || "").trim())
      .filter(Boolean);
    if (!tags.length) return "";
    const kind = tags.find((t) => PART_TAG_RE.test(t));
    return normalisePartTag(kind || tags[0]);
  }

  function sortParts(parts) {
    return (parts || []).filter(Boolean).slice().sort((a, b) =>
      (Number(a.partNumber) || 1) - (Number(b.partNumber) || 1) ||
      String(a.createdAt || "").localeCompare(String(b.createdAt || ""))
    );
  }

  function partLabels(parts) {
    const rows = sortParts(parts);
    const out = new Map();
    const used = new Set();
    rows.forEach((part) => {
      const label = explicitPartLabel(part);
      const n = ssNumberOf(label);
      if (n) { used.add(n); out.set(part, "SS" + n); }
    });
    let next = 1;
    rows.forEach((part) => {
      if (out.has(part)) return;
      const explicit = explicitPartLabel(part);
      if (explicit) { out.set(part, explicit); return; }
      while (used.has(next)) next += 1;
      used.add(next);
      out.set(part, "SS" + next);
    });
    return out;
  }

  function partLabel(part, parts) {
    if (parts && parts.length > 1) {
      const map = partLabels(parts);
      if (map.has(part)) return map.get(part);
    }
    const explicit = explicitPartLabel(part);
    return explicit || "SS" + (Number(part && part.partNumber) || 1);
  }

  A.util = {
    esc, uid, clamp, debounce, el, bytes, formatNumber, formatDate, formatDateLong,
    progressOf, statusLabel, seasonLabel, seasonText, download, parseGenres,
    normalizeText, matchText, isImageName, hashOf, hueOf, motifOf,
    PART_KINDS, partKindOf, partKindLabel,
    ssNumberOf, explicitPartLabel, sortParts, partLabels, partLabel,
  };
})(window.Archive = window.Archive || {});
