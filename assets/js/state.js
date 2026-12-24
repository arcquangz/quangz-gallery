/* Archive OS — application state, validation and derived queries
   Ported from archive-web/assets/js/state.js. Same records, same rules. */
(function (A) {
  "use strict";

  const STATUSES = ["watching", "completed", "plan"];
  const SEASONS = ["", "winter", "spring", "summer", "fall"];
  const SORTS = {
    recent: { label: "Mới thêm gần đây", key: "createdAt", dir: -1 },
    updated: { label: "Vừa cập nhật", key: "updatedAt", dir: -1 },
    title: { label: "Tên A → Z", key: "title", dir: 1 },
    rating: { label: "Điểm cao nhất", key: "rating", dir: -1 },
    year: { label: "Năm phát hành", key: "releaseYear", dir: -1 },
    progress: { label: "Tiến độ xem", key: "progress", dir: -1 },
  };

  const state = {
    items: [],
    loaded: false,
    ui: { search: "", status: "all", genre: "all", sort: "recent", view: "grid", group: false },
  };

  const listeners = new Set();

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function emit(reason) {
    listeners.forEach((fn) => {
      try { fn(reason); } catch (err) { console.error(err); }
    });
  }

  function text(value, max) {
    const s = String(value == null ? "" : value).replace(/\s+/g, " ").trim();
    return max ? s.slice(0, max) : s;
  }

  function blockText(value, max) {
    return String(value == null ? "" : value).replace(/\r\n/g, "\n").trim().slice(0, max || 8000);
  }

  function toInt(value, fallback) {
    const n = parseInt(value, 10);
    return isNaN(n) ? fallback : n;
  }

  /**
   * Normalises arbitrary input into a safe record.
   * Returns { values, errors } — errors is empty when the record is valid.
   */
  function validate(input, existing) {
    const errors = {};
    const title = text(input.title, 200);
    if (!title) errors.title = "Tên anime không được để trống.";

    const total = A.util.clamp(toInt(input.totalEpisodes, 12), 0, 5000);
    const rawCurrent = A.util.clamp(toInt(input.currentEpisode, 0), 0, 5000);
    /* A part with a known total never shows more watched than it has. */
    const current = total > 0 ? Math.min(rawCurrent, total) : rawCurrent;

    let status = STATUSES.indexOf(input.status) !== -1 ? input.status : "plan";

    const yearRaw = String(input.releaseYear == null ? "" : input.releaseYear).trim();
    let year = null;
    if (yearRaw) {
      const parsed = toInt(yearRaw, NaN);
      if (isNaN(parsed) || parsed < 1900 || parsed > 2100) {
        errors.releaseYear = "Năm phát hành phải nằm trong khoảng 1900 – 2100.";
      } else {
        year = parsed;
      }
    }

    const ratingRaw = input.rating === "" || input.rating == null ? null : Number(input.rating);
    let rating = null;
    if (ratingRaw != null) {
      if (isNaN(ratingRaw) || ratingRaw < 0 || ratingRaw > 10) {
        errors.rating = "Điểm phải từ 0 đến 10.";
      } else {
        rating = Math.round(ratingRaw * 10) / 10;
      }
    }

    // Watch link: only absolute http(s) — anything else is a typo, not a link.
    const watchRaw = String(input.watchUrl == null ? "" : input.watchUrl).trim();
    let watchUrl = "";
    if (watchRaw) {
      if (/^https?:\/\/[^\s.]+\.\S+$/i.test(watchRaw)) watchUrl = watchRaw.slice(0, 500);
      else if (/^https?:\/\/localhost(:\d+)?(\/\S*)?$/i.test(watchRaw)) watchUrl = watchRaw;
      else errors.watchUrl = "Link phải bắt đầu bằng http:// hoặc https://";
    }

    const genres = Array.from(new Set(
      (Array.isArray(input.genres) ? input.genres : A.util.parseGenres(input.genres))
        .map((g) => text(g, 40))
        .filter(Boolean)
    )).slice(0, 20);

    const seasonRaw = text(input.season, 20).toLowerCase();
    // Season is strictly the four broadcast seasons; Movie/Recap/SS2 live in extraTags.
    const season = SEASONS.indexOf(seasonRaw) !== -1 ? seasonRaw : "";

    const extraTags = Array.from(new Set(
      (Array.isArray(input.extraTags) ? input.extraTags : [])
        .map((tag) => text(tag, 24))
        .filter(Boolean)
    ));

    const values = {
      title,
      altTitle: text(input.altTitle, 200),
      synopsis: blockText(input.synopsis, 8000),
      genres,
      releaseYear: year,
      season,
      extraTags,
      partNumber: A.util.clamp(toInt(input.partNumber, 1), 1, 99),
      seriesTitle: text(input.seriesTitle, 200) || title,
      totalEpisodes: total,
      currentEpisode: current,
      status,
      rating,
      notes: blockText(input.notes, 8000),
      isFavorite: Boolean(input.isFavorite),
      posterKey: input.posterKey || null,
      posterThumbKey: input.posterThumbKey || null,
      bannerKey: input.bannerKey || null,
      watchUrl: watchUrl,
      watchLabel: text(input.watchLabel, 40),
    };

    return { values, errors, valid: Object.keys(errors).length === 0 };
  }

  function sortValue(anime, key) {
    switch (key) {
      case "title": return A.util.normalizeText(anime.title);
      case "rating": return anime.rating == null ? -1 : anime.rating;
      case "year": return anime.releaseYear == null ? -1 : anime.releaseYear;
      case "progress": return A.util.progressOf(anime).ratio;
      case "updatedAt": return anime.updatedAt || "";
      default: return anime.createdAt || "";
    }
  }

  function query() {
    const ui = state.ui;
    const term = ui.search.trim();
    let rows = state.items.slice();

    if (ui.status !== "all") {
      if (ui.status === "favorites") rows = rows.filter((a) => a.isFavorite);
      else rows = rows.filter((a) => a.status === ui.status);
    }
    if (ui.genre !== "all") {
      rows = rows.filter((a) => (a.genres || []).indexOf(ui.genre) !== -1);
    }
    if (term) {
      rows = rows.filter((a) => {
        const hay = [a.title, a.altTitle, a.synopsis, (a.genres || []).join(" "), (a.extraTags || []).join(" "), a.notes]
          .filter(Boolean).join(" \u0000 ");
        return A.util.matchText(hay, term);
      });
    }

    const sort = SORTS[ui.sort] || SORTS.recent;
    rows.sort((a, b) => {
      const va = sortValue(a, sort.key);
      const vb = sortValue(b, sort.key);
      if (va < vb) return -1 * sort.dir;
      if (va > vb) return 1 * sort.dir;
      return (b.updatedAt || "").localeCompare(a.updatedAt || "");
    });
    return rows;
  }

  function stats() {
    const rows = state.items;
    const out = {
      total: rows.length, watching: 0, completed: 0, plan: 0, favorites: 0,
      episodesWatched: 0, episodesTotal: 0, rated: 0, ratingSum: 0, avgRating: 0, hoursWatched: 0,
      byKind: {},
    };
    A.util.PART_KINDS.forEach((kind) => { out.byKind[kind] = { count: 0, watched: 0, total: 0 }; });
    rows.forEach((a) => {
      if (a.status === "watching") out.watching += 1;
      if (a.status === "completed") out.completed += 1;
      if (a.status === "plan") out.plan += 1;
      if (a.isFavorite) out.favorites += 1;
      const total = Number(a.totalEpisodes) || 0;
      const rawWatched = Number(a.currentEpisode) || 0;
      const watched = total > 0 ? Math.min(rawWatched, total) : rawWatched;
      out.episodesWatched += watched;
      out.episodesTotal += total;
      const bucket = out.byKind[A.util.partKindOf(a)];
      bucket.count += 1;
      bucket.watched += watched;
      bucket.total += total;
      if (typeof a.rating === "number") { out.rated += 1; out.ratingSum += a.rating; }
    });
    out.avgRating = out.rated ? Math.round((out.ratingSum / out.rated) * 10) / 10 : 0;
    out.hoursWatched = Math.round((out.episodesWatched * 24 / 60) * 10) / 10;
    return out;
  }

  function featured(limit) {
    const withBanner = state.items.filter((a) => a.bannerKey);
    const pool = withBanner.length ? withBanner : state.items.slice();
    const scored = pool.map((a) => {
      let score = 0;
      if (a.isFavorite) score += 40;
      if (a.status === "watching") score += 30;
      if (a.status === "completed") score += 10;
      if (a.bannerKey) score += 20;
      score += (Number(a.rating) || 0) * 2;
      score += new Date(a.updatedAt || a.createdAt || 0).getTime() / 1e13;
      return { a, score };
    });
    scored.sort((x, y) => y.score - x.score);
    return scored.slice(0, limit || 5).map((s) => s.a);
  }

  function continueWatching(limit) {
    return state.items
      .filter((a) => a.status === "watching")
      .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))
      .slice(0, limit || 5);
  }

  function recentlyAdded(limit) {
    return state.items
      .slice()
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
      .slice(0, limit || 12);
  }

  function genreTally() {
    const map = new Map();
    state.items.forEach((a) => (a.genres || []).forEach((g) => map.set(g, (map.get(g) || 0) + 1)));
    return Array.from(map.entries())
      .sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0]))
      .map(([name, count]) => ({ name, count }));
  }

  function byId(id) {
    const numeric = Number(id);
    return state.items.find((a) => a.id === numeric) || null;
  }

  /** Older records predate parts and watch links — fill the gaps without rewriting storage. */
  function normaliseRow(row) {
    const next = Object.assign({}, row);
    if (!Number(next.partNumber) || Number(next.partNumber) < 1) next.partNumber = 1;
    next.partNumber = A.util.clamp(Math.round(Number(next.partNumber)), 1, 99);
    next.seriesTitle = next.seriesTitle || next.title || "";
    next.extraTags = Array.isArray(next.extraTags) ? next.extraTags.slice() : [];
    next.watchUrl = next.watchUrl || "";
    next.watchLabel = next.watchLabel || "";
    const total = Number(next.totalEpisodes) || 0;
    next.totalEpisodes = total > 0 ? total : 0;
    next.currentEpisode = Math.max(0, Number(next.currentEpisode) || 0);
    if (next.totalEpisodes > 0 && next.currentEpisode > next.totalEpisodes) {
      next.currentEpisode = next.totalEpisodes;
    }
    return next;
  }

  function seriesKey(row) {
    return A.util.normalizeText(row.seriesTitle || row.title || "");
  }

  /** Every entry that belongs to the same series, this one included, part order. */
  function seriesOf(anime) {
    if (!anime) return [];
    return seriesByKey(seriesKey(anime));
  }

  /** Same lookup by the normalised series key — used by the album route. */
  function seriesByKey(key) {
    const target = String(key || "");
    if (!target) return [];
    return state.items
      .filter((a) => seriesKey(a) === target)
      .sort((a, b) => (a.partNumber || 1) - (b.partNumber || 1) || (a.releaseYear || 0) - (b.releaseYear || 0));
  }

  /** Series that have more than one part — used by the dashboard rail. */
  function multiPartSeries(limit) {
    const map = new Map();
    state.items.forEach((a) => {
      const key = seriesKey(a);
      if (!key) return;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(a);
    });
    const groups = Array.from(map.values())
      .filter((rows) => rows.length > 1)
      .map((rows) => rows.sort((a, b) => (a.partNumber || 1) - (b.partNumber || 1)))
      .sort((a, b) => {
        const ua = a.reduce((m, r) => (r.updatedAt > m ? r.updatedAt : m), "");
        const ub = b.reduce((m, r) => (r.updatedAt > m ? r.updatedAt : m), "");
        return ub.localeCompare(ua);
      });
    return limit ? groups.slice(0, limit) : groups;
  }

  /* ---------------- persistence actions ---------------- */

  async function load() {
    await A.media.preload();
    state.items = (await A.db.allAnime()).map((row) => normaliseRow(row));
    const keys = Array.from(new Set(state.items.map((a) => seriesKey(a))));
    for (const key of keys) await resequence(key);
    state.loaded = true;
    emit("load");
    return state.items;
  }

  /** Parts have no manual field any more: the number is the append order inside
      the album, rebuilt whenever a row joins, leaves or changes series. */
  async function resequence(key) {
    if (!key) return;
    const parts = state.items
      .filter((a) => seriesKey(a) === key)
      .sort((a, b) => (Number(a.partNumber) || 1) - (Number(b.partNumber) || 1) ||
        String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
    for (let i = 0; i < parts.length; i += 1) {
      const next = i + 1;
      if (Number(parts[i].partNumber) === next) continue;
      parts[i].partNumber = next;
      await A.db.putAnime(parts[i]);
    }
  }

  async function create(input) {
    const check = validate(input, null);
    if (!check.valid) return { ok: false, errors: check.errors };
    const now = new Date().toISOString();
    const record = Object.assign({}, check.values, {
      createdAt: now,
      updatedAt: now,
    });
    const key = seriesKey(record);
    const siblings = state.items.filter((a) => seriesKey(a) === key);
    record.partNumber = siblings.length
      ? Math.max.apply(null, siblings.map((a) => Number(a.partNumber) || 1)) + 1
      : 1;
    const saved = await A.db.putAnime(record);
    record.id = saved.id;
    state.items.push(record);
    await resequence(key);
    emit("create");
    return { ok: true, anime: record };
  }

  async function update(id, input) {
    const existing = byId(id);
    if (!existing) return { ok: false, errors: { form: "Không tìm thấy anime này." } };
    const check = validate(input, existing);
    if (!check.valid) return { ok: false, errors: check.errors };

    const removed = [];
    ["posterKey", "posterThumbKey", "bannerKey"].forEach((field) => {
      if (existing[field] && existing[field] !== check.values[field]) removed.push(existing[field]);
    });

    const record = Object.assign({}, existing, check.values, { updatedAt: new Date().toISOString() });
    const oldKey = seriesKey(existing);
    const newKey = seriesKey(record);
    if (oldKey === newKey) {
      // the editor no longer carries a part field; keep the stored sequence
      record.partNumber = existing.partNumber;
    } else {
      const siblings = state.items.filter((a) => a.id !== existing.id && seriesKey(a) === newKey);
      record.partNumber = siblings.length
        ? Math.max.apply(null, siblings.map((a) => Number(a.partNumber) || 1)) + 1
        : 1;
    }
    await A.db.putAnime(record);
    const index = state.items.findIndex((a) => a.id === record.id);
    if (index !== -1) state.items[index] = record;

    for (let i = 0; i < removed.length; i += 1) {
      await A.db.deleteAsset(removed[i]);
      A.media.forget(removed[i]);
    }
    await resequence(newKey);
    if (oldKey !== newKey) await resequence(oldKey);
    emit("update");
    return { ok: true, anime: record };
  }

  async function remove(id) {
    const anime = byId(id);
    if (!anime) return false;
    const key = seriesKey(anime);
    await A.db.deleteAnime(anime.id);
    ["posterKey", "posterThumbKey", "bannerKey"].forEach((field) => {
      if (anime[field]) {
        A.db.deleteAsset(anime[field]).catch(() => {});
        A.media.forget(anime[field]);
      }
    });
    state.items = state.items.filter((a) => a.id !== anime.id);
    await resequence(key);
    emit("remove");
    return true;
  }

  async function setProgress(id, episode) {
    const anime = byId(id);
    if (!anime) return null;
    const total = Number(anime.totalEpisodes) || 0;
    const ceiling = total > 0 ? total : 5000;
    const next = A.util.clamp(toInt(episode, 0), 0, ceiling);
    const record = Object.assign({}, anime, { currentEpisode: next, updatedAt: new Date().toISOString() });

    /* Watch count never flips status on its own — finishing a part is a button. */
    if (anime.status === "plan" && next > 0) record.status = "watching";
    else if (anime.status === "completed" && (total <= 0 ? next === 0 : next < total)) record.status = "watching";

    await A.db.putAnime(record);
    const index = state.items.findIndex((a) => a.id === id);
    if (index !== -1) state.items[index] = record;
    emit("progress");
    return record;
  }

  /** Total episodes is optional and lives beside the counter, not in the add form. */
  async function setTotal(id, total) {
    const anime = byId(id);
    if (!anime) return null;
    const next = A.util.clamp(toInt(total, 0), 0, 5000);
    const record = Object.assign({}, anime, { totalEpisodes: next, updatedAt: new Date().toISOString() });
    /* Lowering the total below what was counted pulls the counter down with it. */
    if (next > 0 && Number(record.currentEpisode) > next) record.currentEpisode = next;
    await A.db.putAnime(record);
    const index = state.items.findIndex((a) => a.id === id);
    if (index !== -1) state.items[index] = record;
    emit("progress");
    return record;
  }

  /** Move every animevietsub watch link to a new domain, keeping the path intact. */
  async function rewriteWatchHosts(domain) {
    let changed = 0;
    for (let i = 0; i < state.items.length; i += 1) {
      const anime = state.items[i];
      if (!anime.watchUrl) continue;
      const next = A.settings.rewriteAvsUrl(anime.watchUrl, domain);
      if (!next || next === anime.watchUrl) continue;
      const record = Object.assign({}, anime, { watchUrl: next, updatedAt: new Date().toISOString() });
      await A.db.putAnime(record);
      state.items[i] = record;
      changed += 1;
    }
    if (changed) emit("progress");
    return changed;
  }

  async function toggleFavorite(id) {
    const anime = byId(id);
    if (!anime) return null;
    const record = Object.assign({}, anime, {
      isFavorite: !anime.isFavorite,
      updatedAt: new Date().toISOString(),
    });
    await A.db.putAnime(record);
    const index = state.items.findIndex((a) => a.id === id);
    if (index !== -1) state.items[index] = record;
    emit("favorite");
    return record;
  }

  async function setStatus(id, status) {
    const anime = byId(id);
    if (!anime || STATUSES.indexOf(status) === -1) return null;
    const record = Object.assign({}, anime, { status, updatedAt: new Date().toISOString() });
    if (status === "plan") record.currentEpisode = 0;
    await A.db.putAnime(record);
    const index = state.items.findIndex((a) => a.id === id);
    if (index !== -1) state.items[index] = record;
    emit("status");
    return record;
  }

  async function clearAll() {
    await A.db.clearAnime();
    await A.db.clearAssets();
    A.media.reset();
    state.items = [];
    emit("clear");
  }

  A.state = {
    get items() { return state.items; },
    get ui() { return state.ui; },
    get loaded() { return state.loaded; },
    STATUSES, SEASONS, SORTS,
    subscribe, emit, validate, query, stats, featured, continueWatching,
    recentlyAdded, genreTally, byId, seriesOf, seriesByKey, seriesKey, multiPartSeries, normaliseRow,
    load, create, update, remove, setProgress, setTotal, rewriteWatchHosts, toggleFavorite, setStatus, clearAll,
  };
  A.bus = { subscribe, emit };
})(window.Archive = window.Archive || {});
